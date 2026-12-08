import {
  Injectable,
  ServiceUnavailableException,
  UnprocessableEntityException,
} from "@nestjs/common";
import { execFile } from "node:child_process";
import { mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { promisify } from "node:util";
import { createHash } from "node:crypto";
import { MinioService } from "../common/storage/minio.service";

const exec = promisify(execFile);
type Track = {
  id: string;
  language: string;
  label: string;
  objectKey: string;
  format: string;
};
export type PackageInput = {
  videoId: string;
  movieId: string;
  playlist: string;
  tracks: Track[];
};

@Injectable()
export class OfflinePackageService {
  private active: string | null = null;
  private failure: { key: string; until: number } | null = null;
  constructor(private readonly storage: MinioService) {}

  async prepare(input: PackageInput) {
    const version = createHash("sha256")
      .update(JSON.stringify(input))
      .digest("hex");
    const key = `videos/${input.movieId}/hls/offline/${version}.mp4`;
    const bytes = await this.storage.objectSize(key);
    if (bytes) return { key, bytes, version };
    if (this.failure?.key === key && this.failure.until > Date.now())
      throw new ServiceUnavailableException(
        "Download preparation failed. Please retry shortly.",
      );
    if (!this.active) {
      this.active = key;
      void this.build(input, key)
        .catch(() => {
          this.failure = { key, until: Date.now() + 60_000 };
        })
        .finally(() => {
          this.active = null;
        });
    }
    return null;
  }

  private async build(input: PackageInput, key: string) {
    const dir = await mkdtemp(join(tmpdir(), "myanflix-offline-"));
    try {
      const playlist = await this.storage.readText(input.playlist);
      const lines = playlist.split(/\r?\n/).map((line) => line.trim());
      const segments = lines.filter((line) => line && !line.startsWith("#"));
      if (
        !lines.includes("#EXT-X-ENDLIST") ||
        !segments.length ||
        lines.some((line) =>
          /^#EXT-X-(KEY|MAP|BYTERANGE|DISCONTINUITY)/.test(line),
        ) ||
        segments.some((file) => !/^[\w-]+\.ts$/.test(file))
      )
        throw new UnprocessableEntityException("Unsupported offline rendition");
      const prefix = input.playlist.slice(
        0,
        input.playlist.lastIndexOf("/") + 1,
      );
      // Copy compressed packets into one MP4. Feed segment bytes through disk,
      // keeping memory bounded and avoiding a full video re-encode.
      const { createWriteStream } = await import("node:fs");
      const { pipeline } = await import("node:stream/promises");
      for (const [i, name] of segments.entries()) {
        const source = await this.storage.getObjectStream(prefix + name);
        if (!source) throw new Error("Missing video segment");
        await pipeline(
          source.stream,
          createWriteStream(join(dir, "input.ts"), { flags: i ? "a" : "w" }),
        );
      }
      const args = [
        "-nostdin",
        "-loglevel",
        "error",
        "-protocol_whitelist",
        "file",
        "-f",
        "mpegts",
        "-i",
        "input.ts",
      ];
      const maps = ["-map", "0:v:0", "-map", "0:a:0?"];
      for (const [index, track] of input.tracks.entries()) {
        const file = "sub-" + index;
        const format = track.format.toLowerCase();
        const decoder = format === "vtt" ? "webvtt" : format;
        if (!["webvtt", "srt", "ass"].includes(decoder))
          throw new Error("Unsupported subtitle format");
        await writeFile(
          join(dir, file),
          await this.storage.readText(track.objectKey),
        );
        args.push("-protocol_whitelist", "file", "-f", decoder, "-i", file);
        maps.push(
          "-map",
          String(index + 1) + ":s:0",
          "-metadata:s:s:" + index,
          "title=" + track.label,
          "-metadata:s:s:" + index,
          "language=" +
            ({ en: "eng", my: "mya" }[track.language] ?? track.language),
        );
      }
      await exec(
        "ffmpeg",
        [
          ...args,
          ...maps,
          "-c:v",
          "copy",
          "-c:a",
          "copy",
          "-c:s",
          "mov_text",
          "-movflags",
          "+faststart",
          "movie.mp4",
        ],
        { cwd: dir, timeout: 15 * 60_000 },
      );
      await this.storage.uploadFile(key, join(dir, "movie.mp4"));
    } finally {
      await rm(dir, { recursive: true, force: true });
    }
  }
}
