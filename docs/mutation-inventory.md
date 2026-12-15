# MyanFlix concurrency audit inventory

Source snapshot after the changes. Links give project, path and line. Routes show the global API prefix and controller decorators. Direct calls name the first service calls or controller helpers. The query section lists Prisma calls on financial, ticket, download and upload models plus raw SQL sites, including nonfinancial locks. SQL previews are abbreviated. The client section lists literal HTTP mutations detectable in TypeScript. Paths built from variables retain their source expressions. Dynamic calls, native code and untracked generated clients are outside this index. Inclusion is a trace location, not a finding or a passing test.

## Mutation routes (192)

| Verb | Route | Source | Handler | Direct calls |
|---|---|---|---|---|
| `POST` | `/api/actors` | [myanflix-backend/src/actors/actors.controller.ts:80](../src/actors/actors.controller.ts#L80) | `ActorsController.create` | `actorsService.create` |
| `PUT` | `/api/actors/:id` | [myanflix-backend/src/actors/actors.controller.ts:91](../src/actors/actors.controller.ts#L91) | `ActorsController.update` | `actorsService.update` |
| `DELETE` | `/api/actors/:id` | [myanflix-backend/src/actors/actors.controller.ts:103](../src/actors/actors.controller.ts#L103) | `ActorsController.remove` | `actorsService.remove` |
| `PUT` | `/api/ads/admin/settings` | [myanflix-backend/src/ads/ads-admin.controller.ts:70](../src/ads/ads-admin.controller.ts#L70) | `AdsAdminController.updateSettings` | `settings.update` |
| `POST` | `/api/ads/admin` | [myanflix-backend/src/ads/ads-admin.controller.ts:103](../src/ads/ads-admin.controller.ts#L103) | `AdsAdminController.create` | `ads.create` |
| `PATCH` | `/api/ads/admin/:id` | [myanflix-backend/src/ads/ads-admin.controller.ts:118](../src/ads/ads-admin.controller.ts#L118) | `AdsAdminController.update` | `ads.update` |
| `POST` | `/api/ads/admin/:id/video/attach` | [myanflix-backend/src/ads/ads-admin.controller.ts:129](../src/ads/ads-admin.controller.ts#L129) | `AdsAdminController.attachVideo` | `video.attach, ads.findOne` |
| `POST` | `/api/ads/admin/:id/image` | [myanflix-backend/src/ads/ads-admin.controller.ts:142](../src/ads/ads-admin.controller.ts#L142) | `AdsAdminController.attachImage` | `image.attach` |
| `DELETE` | `/api/ads/admin/:id` | [myanflix-backend/src/ads/ads-admin.controller.ts:158](../src/ads/ads-admin.controller.ts#L158) | `AdsAdminController.remove` | `ads.remove` |
| `POST` | `/api/ads/session` | [myanflix-backend/src/ads/ads.controller.ts:49](../src/ads/ads.controller.ts#L49) | `AdsController.session` | `decisions.session` |
| `POST` | `/api/ads/midroll` | [myanflix-backend/src/ads/ads.controller.ts:71](../src/ads/ads.controller.ts#L71) | `AdsController.midroll` | `decisions.midroll` |
| `POST` | `/api/ads/preroll` | [myanflix-backend/src/ads/ads.controller.ts:94](../src/ads/ads.controller.ts#L94) | `AdsController.decide` | `decisions.preroll` |
| `POST` | `/api/ads/playbacks/:playbackId/events` | [myanflix-backend/src/ads/ads.controller.ts:116](../src/ads/ads.controller.ts#L116) | `AdsController.event` | `decisions.recordEvent` |
| `POST` | `/api/auth/login` | [myanflix-backend/src/auth/auth.controller.ts:27](../src/auth/auth.controller.ts#L27) | `AuthController.login` | `authService.login` |
| `POST` | `/api/auth/phone/check` | [myanflix-backend/src/auth/auth.controller.ts:35](../src/auth/auth.controller.ts#L35) | `AuthController.checkPhone` | `authService.checkPhoneExists` |
| `POST` | `/api/auth/phone/verify-password` | [myanflix-backend/src/auth/auth.controller.ts:43](../src/auth/auth.controller.ts#L43) | `AuthController.verifyPhonePassword` | `authService.verifyPhonePassword` |
| `POST` | `/api/auth/otp/request` | [myanflix-backend/src/auth/auth.controller.ts:51](../src/auth/auth.controller.ts#L51) | `AuthController.requestOtp` | `authService.requestPhoneOtp` |
| `POST` | `/api/auth/otp/verify` | [myanflix-backend/src/auth/auth.controller.ts:60](../src/auth/auth.controller.ts#L60) | `AuthController.verifyOtp` | `authService.verifyPhoneOtp` |
| `POST` | `/api/auth/password/reset` | [myanflix-backend/src/auth/auth.controller.ts:79](../src/auth/auth.controller.ts#L79) | `AuthController.resetPassword` | `authService.resetPasswordWithOtp` |
| `POST` | `/api/auth/refresh` | [myanflix-backend/src/auth/auth.controller.ts:91](../src/auth/auth.controller.ts#L91) | `AuthController.refresh` | `authService.refresh` |
| `POST` | `/api/auth/logout` | [myanflix-backend/src/auth/auth.controller.ts:99](../src/auth/auth.controller.ts#L99) | `AuthController.logout` | `authService.logout` |
| `POST` | `/api/auth/google` | [myanflix-backend/src/auth/google/google-auth.controller.ts:18](../src/auth/google/google-auth.controller.ts#L18) | `GoogleAuthController.loginWithGoogle` | `googleAuthService.loginWithGoogle` |
| `DELETE` | `/api/bank-events/binding` | [myanflix-backend/src/bank-events/bank-events-binding.controller.ts:47](../src/bank-events/bank-events-binding.controller.ts#L47) | `BankEventsBindingController.resetBinding` | `binding.reset` |
| `POST` | `/api/bank-events/match` | [myanflix-backend/src/bank-events/bank-events.controller.ts:51](../src/bank-events/bank-events.controller.ts#L51) | `BankEventsController.match` | `bankEventsService.processBatch` |
| `POST` | `/api/bank-events/status` | [myanflix-backend/src/bank-events/bank-events.controller.ts:58](../src/bank-events/bank-events.controller.ts#L58) | `BankEventsController.status` | `bankEventsService.readStatuses` |
| `POST` | `/api/bank-events/transactions/:id/screenshot` | [myanflix-backend/src/bank-events/bank-events.controller.ts:65](../src/bank-events/bank-events.controller.ts#L65) | `BankEventsController.attachTransactionScreenshot` | `bankEventsService.attachTransactionScreenshot` |
| `POST` | `/api/bank-events/deposits/:id/screenshot` | [myanflix-backend/src/bank-events/bank-events.controller.ts:85](../src/bank-events/bank-events.controller.ts#L85) | `BankEventsController.attachDepositScreenshot` | `bankEventsService.attachScreenshot` |
| `POST` | `/api/bank-events/withdrawals/:id/screenshot` | [myanflix-backend/src/bank-events/bank-events.controller.ts:100](../src/bank-events/bank-events.controller.ts#L100) | `BankEventsController.attachWithdrawalScreenshot` | `bankEventsService.attachScreenshot` |
| `POST` | `/api/withdrawals/:id/payout-preparation` | [myanflix-backend/src/bank-events/payout-preparation.controller.ts:129](../src/bank-events/payout-preparation.controller.ts#L129) | `AdminPayoutPreparationController.queue` | `preparations.queue` |
| `POST` | `/api/withdrawals/:id/payout-preparation/reconcile-receipt` | [myanflix-backend/src/bank-events/payout-preparation.controller.ts:142](../src/bank-events/payout-preparation.controller.ts#L142) | `AdminPayoutPreparationController.matchReceipt` | `preparations.matchBankReceipt` |
| `POST` | `/api/withdrawals/:id/payout-preparation/confirm-failure` | [myanflix-backend/src/bank-events/payout-preparation.controller.ts:156](../src/bank-events/payout-preparation.controller.ts#L156) | `AdminPayoutPreparationController.confirmBankFailure` | `preparations.confirmBankFailure` |
| `POST` | `/api/bank-events/payout-preparations/claim` | [myanflix-backend/src/bank-events/payout-preparation.controller.ts:178](../src/bank-events/payout-preparation.controller.ts#L178) | `MonitorPayoutPreparationController.claim` | `preparations.claim` |
| `POST` | `/api/bank-events/payout-preparations/waiting-for-receipt` | [myanflix-backend/src/bank-events/payout-preparation.controller.ts:186](../src/bank-events/payout-preparation.controller.ts#L186) | `MonitorPayoutPreparationController.waitingForReceipt` | `preparations.waitingForReceipt` |
| `POST` | `/api/bank-events/payout-preparations/:attemptId/dispatch` | [myanflix-backend/src/bank-events/payout-preparation.controller.ts:195](../src/bank-events/payout-preparation.controller.ts#L195) | `MonitorPayoutPreparationController.dispatch` | `preparations.dispatch` |
| `POST` | `/api/bank-events/payout-preparations/:attemptId/result` | [myanflix-backend/src/bank-events/payout-preparation.controller.ts:203](../src/bank-events/payout-preparation.controller.ts#L203) | `MonitorPayoutPreparationController.report` | `preparations.report` |
| `POST` | `/api/bank-events/payout-preparations/:attemptId/receipt-review` | [myanflix-backend/src/bank-events/payout-preparation.controller.ts:211](../src/bank-events/payout-preparation.controller.ts#L211) | `MonitorPayoutPreparationController.flagReceiptForReview` | `preparations.flagReceiptForReview` |
| `POST` | `/api/bank-events/payout-preparations/:attemptId/receipt` | [myanflix-backend/src/bank-events/payout-preparation.controller.ts:216](../src/bank-events/payout-preparation.controller.ts#L216) | `MonitorPayoutPreparationController.saveReceipt` | `preparations.saveReceipt` |
| `POST` | `/api/book-authors` | [myanflix-backend/src/book-authors/book-authors.controller.ts:66](../src/book-authors/book-authors.controller.ts#L66) | `BookAuthorsController.create` | `bookAuthorsService.create` |
| `PUT` | `/api/book-authors/:id` | [myanflix-backend/src/book-authors/book-authors.controller.ts:77](../src/book-authors/book-authors.controller.ts#L77) | `BookAuthorsController.update` | `bookAuthorsService.update` |
| `DELETE` | `/api/book-authors/:id` | [myanflix-backend/src/book-authors/book-authors.controller.ts:89](../src/book-authors/book-authors.controller.ts#L89) | `BookAuthorsController.remove` | `bookAuthorsService.remove` |
| `POST` | `/api/book-categories` | [myanflix-backend/src/book-categories/book-categories.controller.ts:45](../src/book-categories/book-categories.controller.ts#L45) | `BookCategoriesController.create` | `service.create` |
| `PUT` | `/api/book-categories/:id` | [myanflix-backend/src/book-categories/book-categories.controller.ts:55](../src/book-categories/book-categories.controller.ts#L55) | `BookCategoriesController.update` | `service.update` |
| `DELETE` | `/api/book-categories/:id` | [myanflix-backend/src/book-categories/book-categories.controller.ts:66](../src/book-categories/book-categories.controller.ts#L66) | `BookCategoriesController.remove` | `service.remove` |
| `POST` | `/api/books` | [myanflix-backend/src/books/books.controller.ts:102](../src/books/books.controller.ts#L102) | `BooksController.create` | `booksService.create` |
| `PUT` | `/api/books/:id` | [myanflix-backend/src/books/books.controller.ts:113](../src/books/books.controller.ts#L113) | `BooksController.update` | `booksService.update` |
| `DELETE` | `/api/books/:id` | [myanflix-backend/src/books/books.controller.ts:125](../src/books/books.controller.ts#L125) | `BooksController.remove` | `booksService.remove` |
| `POST` | `/api/books/:id/editions` | [myanflix-backend/src/books/books.controller.ts:140](../src/books/books.controller.ts#L140) | `BooksController.addEdition` | `booksService.addEdition` |
| `PUT` | `/api/books/:id/editions/:editionId` | [myanflix-backend/src/books/books.controller.ts:158](../src/books/books.controller.ts#L158) | `BooksController.updateEdition` | `booksService.getEditionStatusOrThrow, authority.assertHas, booksService.updateEdition` |
| `DELETE` | `/api/books/:id/editions/:editionId` | [myanflix-backend/src/books/books.controller.ts:199](../src/books/books.controller.ts#L199) | `BooksController.removeEdition` | `booksService.removeEdition` |
| `POST` | `/api/books/:id/editions/:editionId/parts` | [myanflix-backend/src/books/books.controller.ts:248](../src/books/books.controller.ts#L248) | `BooksController.createPart` | `booksService.createPart` |
| `PATCH` | `/api/books/:id/editions/:editionId/parts/reorder` | [myanflix-backend/src/books/books.controller.ts:262](../src/books/books.controller.ts#L262) | `BooksController.reorderParts` | `booksService.reorderParts` |
| `PUT` | `/api/books/:id/editions/:editionId/parts/:partId` | [myanflix-backend/src/books/books.controller.ts:275](../src/books/books.controller.ts#L275) | `BooksController.updatePart` | `booksService.updatePart` |
| `DELETE` | `/api/books/:id/editions/:editionId/parts/:partId` | [myanflix-backend/src/books/books.controller.ts:296](../src/books/books.controller.ts#L296) | `BooksController.deletePart` | `booksService.deletePart` |
| `POST` | `/api/books/:id/editions/:editionId/chapters/:chapterId/process` | [myanflix-backend/src/books/books.controller.ts:314](../src/books/books.controller.ts#L314) | `BooksController.process` | `booksService.startProcessing` |
| `POST` | `/api/books/:id/editions/:editionId/chapters` | [myanflix-backend/src/books/books.controller.ts:359](../src/books/books.controller.ts#L359) | `BooksController.createChapter` | `booksService.createChapter` |
| `PATCH` | `/api/books/:id/editions/:editionId/chapters/reorder` | [myanflix-backend/src/books/books.controller.ts:378](../src/books/books.controller.ts#L378) | `BooksController.reorderChapters` | `booksService.reorderChapters` |
| `PUT` | `/api/books/:id/editions/:editionId/chapters/:chapterId` | [myanflix-backend/src/books/books.controller.ts:407](../src/books/books.controller.ts#L407) | `BooksController.updateChapter` | `booksService.updateChapter` |
| `DELETE` | `/api/books/:id/editions/:editionId/chapters/:chapterId` | [myanflix-backend/src/books/books.controller.ts:427](../src/books/books.controller.ts#L427) | `BooksController.deleteChapter` | `booksService.deleteChapter` |
| `POST` | `/api/books/:id/editions/:editionId/chapters/:chapterId/sections` | [myanflix-backend/src/books/books.controller.ts:461](../src/books/books.controller.ts#L461) | `BooksController.createSection` | `booksService.createSection` |
| `PATCH` | `/api/books/:id/editions/:editionId/chapters/:chapterId/sections/reorder` | [myanflix-backend/src/books/books.controller.ts:482](../src/books/books.controller.ts#L482) | `BooksController.reorderSections` | `booksService.reorderSections` |
| `PUT` | `/api/books/:id/editions/:editionId/chapters/:chapterId/sections/:sectionId` | [myanflix-backend/src/books/books.controller.ts:502](../src/books/books.controller.ts#L502) | `BooksController.updateSection` | `booksService.updateSection` |
| `DELETE` | `/api/books/:id/editions/:editionId/chapters/:chapterId/sections/:sectionId` | [myanflix-backend/src/books/books.controller.ts:524](../src/books/books.controller.ts#L524) | `BooksController.deleteSection` | `booksService.deleteSection` |
| `PATCH` | `/api/books/:id/editions/:editionId/reading-progress` | [myanflix-backend/src/books/books.controller.ts:598](../src/books/books.controller.ts#L598) | `BooksController.updateReadingProgress` | `booksService.updateReadingProgress, readingProgressPayload` |
| `POST` | `/api/categories` | [myanflix-backend/src/categories/categories.controller.ts:36](../src/categories/categories.controller.ts#L36) | `CategoriesController.create` | `categoriesService.create` |
| `PUT` | `/api/categories/:id` | [myanflix-backend/src/categories/categories.controller.ts:46](../src/categories/categories.controller.ts#L46) | `CategoriesController.update` | `categoriesService.update` |
| `DELETE` | `/api/categories/:id` | [myanflix-backend/src/categories/categories.controller.ts:57](../src/categories/categories.controller.ts#L57) | `CategoriesController.remove` | `categoriesService.remove` |
| `POST` | `/api/comments` | [myanflix-backend/src/comments/comments.controller.ts:54](../src/comments/comments.controller.ts#L54) | `CommentsController.create` | `commentsService.create` |
| `DELETE` | `/api/comments/:id` | [myanflix-backend/src/comments/comments.controller.ts:62](../src/comments/comments.controller.ts#L62) | `CommentsController.remove` | `commentsService.remove` |
| `POST` | `/api/deposits` | [myanflix-backend/src/deposits/deposits.controller.ts:39](../src/deposits/deposits.controller.ts#L39) | `DepositsController.create` | `depositsService.create` |
| `POST` | `/api/deposits/manual` | [myanflix-backend/src/deposits/deposits.controller.ts:99](../src/deposits/deposits.controller.ts#L99) | `DepositsController.createManual` | `depositsService.createManual` |
| `PATCH` | `/api/deposits/:id/approve` | [myanflix-backend/src/deposits/deposits.controller.ts:109](../src/deposits/deposits.controller.ts#L109) | `DepositsController.approve` | `depositsService.approve` |
| `PATCH` | `/api/deposits/:id/reject` | [myanflix-backend/src/deposits/deposits.controller.ts:120](../src/deposits/deposits.controller.ts#L120) | `DepositsController.reject` | `depositsService.reject` |
| `PATCH` | `/api/deposits/:id/receiving-account` | [myanflix-backend/src/deposits/deposits.controller.ts:131](../src/deposits/deposits.controller.ts#L131) | `DepositsController.updateReceivingAccount` | `depositsService.updateReceivingAccount` |
| `PATCH` | `/api/deposits/:id/verification` | [myanflix-backend/src/deposits/deposits.controller.ts:143](../src/deposits/deposits.controller.ts#L143) | `DepositsController.reviewVerification` | `depositsService.reviewVerification` |
| `POST` | `/api/feedback` | [myanflix-backend/src/feedback/feedback.controller.ts:17](../src/feedback/feedback.controller.ts#L17) | `FeedbackController.create` | `feedbackService.create` |
| `PATCH` | `/api/finance-settings` | [myanflix-backend/src/finance-settings/finance-settings.controller.ts:25](../src/finance-settings/finance-settings.controller.ts#L25) | `FinanceSettingsController.update` | `financeSettingsService.update` |
| `POST` | `/api/home/promos` | [myanflix-backend/src/home/home.controller.ts:69](../src/home/home.controller.ts#L69) | `HomeController.create` | `promos.create` |
| `PATCH` | `/api/home/promos/reorder` | [myanflix-backend/src/home/home.controller.ts:79](../src/home/home.controller.ts#L79) | `HomeController.reorder` | `promos.reorder` |
| `PATCH` | `/api/home/promos/:id` | [myanflix-backend/src/home/home.controller.ts:89](../src/home/home.controller.ts#L89) | `HomeController.update` | `promos.update` |
| `DELETE` | `/api/home/promos/:id` | [myanflix-backend/src/home/home.controller.ts:100](../src/home/home.controller.ts#L100) | `HomeController.remove` | `promos.remove` |
| `PUT` | `/api/home/settings` | [myanflix-backend/src/home/home.controller.ts:118](../src/home/home.controller.ts#L118) | `HomeController.updateSettings` | `promos.updateSettings` |
| `PUT` | `/api/levels/reorder` | [myanflix-backend/src/levels/levels.controller.ts:51](../src/levels/levels.controller.ts#L51) | `LevelsController.reorder` | `service.reorder` |
| `POST` | `/api/levels` | [myanflix-backend/src/levels/levels.controller.ts:61](../src/levels/levels.controller.ts#L61) | `LevelsController.create` | `service.create` |
| `PUT` | `/api/levels/:id` | [myanflix-backend/src/levels/levels.controller.ts:68](../src/levels/levels.controller.ts#L68) | `LevelsController.update` | `service.update` |
| `DELETE` | `/api/levels/:id` | [myanflix-backend/src/levels/levels.controller.ts:79](../src/levels/levels.controller.ts#L79) | `LevelsController.remove` | `service.remove` |
| `POST` | `/api/lottery/activity` | [myanflix-backend/src/lottery/analytics/lottery-activity.controller.ts:19](../src/lottery/analytics/lottery-activity.controller.ts#L19) | `LotteryActivityController.record` | `activity.record` |
| `POST` | `/api/lottery/admin/claims/:id/confirm` | [myanflix-backend/src/lottery/claims/lottery-claims-admin.controller.ts:56](../src/lottery/claims/lottery-claims-admin.controller.ts#L56) | `LotteryClaimsAdminController.confirm` | `claims.confirm` |
| `POST` | `/api/lottery/admin/claims/:id/reject` | [myanflix-backend/src/lottery/claims/lottery-claims-admin.controller.ts:66](../src/lottery/claims/lottery-claims-admin.controller.ts#L66) | `LotteryClaimsAdminController.reject` | `claims.reject` |
| `POST` | `/api/lottery/admin/claims/:id/reopen` | [myanflix-backend/src/lottery/claims/lottery-claims-admin.controller.ts:77](../src/lottery/claims/lottery-claims-admin.controller.ts#L77) | `LotteryClaimsAdminController.reopen` | `claims.reopen` |
| `POST` | `/api/lottery/claims` | [myanflix-backend/src/lottery/claims/lottery-claims.controller.ts:42](../src/lottery/claims/lottery-claims.controller.ts#L42) | `LotteryClaimsController.request` | `claims.request` |
| `POST` | `/api/lottery/admin/draws` | [myanflix-backend/src/lottery/lottery-draws-admin.controller.ts:46](../src/lottery/lottery-draws-admin.controller.ts#L46) | `LotteryDrawsAdminController.create` | `draws.create` |
| `PATCH` | `/api/lottery/admin/draws/:id` | [myanflix-backend/src/lottery/lottery-draws-admin.controller.ts:61](../src/lottery/lottery-draws-admin.controller.ts#L61) | `LotteryDrawsAdminController.update` | `draws.update` |
| `POST` | `/api/lottery/admin/draws/:id/open` | [myanflix-backend/src/lottery/lottery-draws-admin.controller.ts:72](../src/lottery/lottery-draws-admin.controller.ts#L72) | `LotteryDrawsAdminController.open` | `draws.open` |
| `POST` | `/api/lottery/admin/draws/:id/pause` | [myanflix-backend/src/lottery/lottery-draws-admin.controller.ts:82](../src/lottery/lottery-draws-admin.controller.ts#L82) | `LotteryDrawsAdminController.pause` | `draws.pause` |
| `POST` | `/api/lottery/admin/draws/:id/close` | [myanflix-backend/src/lottery/lottery-draws-admin.controller.ts:92](../src/lottery/lottery-draws-admin.controller.ts#L92) | `LotteryDrawsAdminController.close` | `draws.close` |
| `POST` | `/api/lottery/admin/draws/:id/reopen` | [myanflix-backend/src/lottery/lottery-draws-admin.controller.ts:103](../src/lottery/lottery-draws-admin.controller.ts#L103) | `LotteryDrawsAdminController.reopen` | `draws.reopen` |
| `PUT` | `/api/lottery/admin/draws/:id/off-sale` | [myanflix-backend/src/lottery/lottery-draws-admin.controller.ts:114](../src/lottery/lottery-draws-admin.controller.ts#L114) | `LotteryDrawsAdminController.setOffSale` | `draws.setOffSale` |
| `POST` | `/api/lottery/draws/:drawNo/availability` | [myanflix-backend/src/lottery/lottery-draws.controller.ts:48](../src/lottery/lottery-draws.controller.ts#L48) | `LotteryDrawsController.availability` | `draws.availability` |
| `PATCH` | `/api/lottery/admin/dreams/:id` | [myanflix-backend/src/lottery/lottery-dreams-admin.controller.ts:63](../src/lottery/lottery-dreams-admin.controller.ts#L63) | `LotteryDreamsAdminController.update` | `dreams.update` |
| `POST` | `/api/lottery/admin/dreams/import` | [myanflix-backend/src/lottery/lottery-dreams-admin.controller.ts:78](../src/lottery/lottery-dreams-admin.controller.ts#L78) | `LotteryDreamsAdminController.import` | `dreams.import` |
| `POST` | `/api/lottery/purchases` | [myanflix-backend/src/lottery/lottery-purchases.controller.ts:21](../src/lottery/lottery-purchases.controller.ts#L21) | `LotteryPurchasesController.create` | `purchases.create` |
| `PATCH` | `/api/lottery/admin/settings` | [myanflix-backend/src/lottery/lottery-settings-admin.controller.ts:26](../src/lottery/lottery-settings-admin.controller.ts#L26) | `LotterySettingsAdminController.update` | `settings.update` |
| `POST` | `/api/lottery/admin/draws/:id/publish` | [myanflix-backend/src/lottery/results/lottery-publish-admin.controller.ts:47](../src/lottery/results/lottery-publish-admin.controller.ts#L47) | `LotteryPublishAdminController.publishDraw` | `publish.publish` |
| `PUT` | `/api/lottery/admin/draws/:id/results` | [myanflix-backend/src/lottery/results/lottery-results-admin.controller.ts:40](../src/lottery/results/lottery-results-admin.controller.ts#L40) | `LotteryResultsAdminController.enter` | `results.enter` |
| `POST` | `/api/lottery/admin/draws/:id/results/fetch` | [myanflix-backend/src/lottery/results/lottery-results-admin.controller.ts:51](../src/lottery/results/lottery-results-admin.controller.ts#L51) | `LotteryResultsAdminController.fetchNow` | `results.fetchNow` |
| `POST` | `/api/lottery/lucky-draws/:id/purchases` | [myanflix-backend/src/lucky-draw/lucky.controller.ts:44](../src/lucky-draw/lucky.controller.ts#L44) | `LuckyController.buy` | `service.buy` |
| `POST` | `/api/lottery/admin/lucky-draws` | [myanflix-backend/src/lucky-draw/lucky.controller.ts:60](../src/lucky-draw/lucky.controller.ts#L60) | `LuckyAdminController.create` | `service.create` |
| `POST` | `/api/lottery/admin/lucky-draws/:id/winner` | [myanflix-backend/src/lucky-draw/lucky.controller.ts:77](../src/lucky-draw/lucky.controller.ts#L77) | `LuckyAdminController.draw` | `service.draw` |
| `POST` | `/api/movies` | [myanflix-backend/src/movies/movies.controller.ts:134](../src/movies/movies.controller.ts#L134) | `MoviesController.create` | `moviesService.create` |
| `POST` | `/api/movies/upload-placeholder` | [myanflix-backend/src/movies/movies.controller.ts:155](../src/movies/movies.controller.ts#L155) | `MoviesController.createUploadPlaceholder` | `moviesService.createUploadPlaceholder` |
| `POST` | `/api/movies/durations/backfill` | [myanflix-backend/src/movies/movies.controller.ts:184](../src/movies/movies.controller.ts#L184) | `MoviesController.backfillDurations` | `videoDurationService.backfill` |
| `PUT` | `/api/movies/:id` | [myanflix-backend/src/movies/movies.controller.ts:204](../src/movies/movies.controller.ts#L204) | `MoviesController.update` | `moviesService.getStatusOrThrow, authority.assertHas, moviesService.update` |
| `DELETE` | `/api/movies/:id` | [myanflix-backend/src/movies/movies.controller.ts:236](../src/movies/movies.controller.ts#L236) | `MoviesController.remove` | `moviesService.remove` |
| `PATCH` | `/api/notifications/:id/read` | [myanflix-backend/src/notifications/notifications.controller.ts:40](../src/notifications/notifications.controller.ts#L40) | `NotificationsController.markAsRead` | `notificationsService.markAsRead` |
| `PATCH` | `/api/notifications/read-all` | [myanflix-backend/src/notifications/notifications.controller.ts:48](../src/notifications/notifications.controller.ts#L48) | `NotificationsController.markAllAsRead` | `notificationsService.markAllAsRead` |
| `POST` | `/api/payment-accounts/types` | [myanflix-backend/src/payment-accounts/payment-accounts.controller.ts:51](../src/payment-accounts/payment-accounts.controller.ts#L51) | `PaymentAccountsController.createType` | `paymentAccountsService.createType` |
| `PATCH` | `/api/payment-accounts/types/:id` | [myanflix-backend/src/payment-accounts/payment-accounts.controller.ts:61](../src/payment-accounts/payment-accounts.controller.ts#L61) | `PaymentAccountsController.updateType` | `paymentAccountsService.updateType` |
| `DELETE` | `/api/payment-accounts/types/:id` | [myanflix-backend/src/payment-accounts/payment-accounts.controller.ts:72](../src/payment-accounts/payment-accounts.controller.ts#L72) | `PaymentAccountsController.removeType` | `paymentAccountsService.removeType` |
| `POST` | `/api/payment-accounts/:id/transactions` | [myanflix-backend/src/payment-accounts/payment-accounts.controller.ts:109](../src/payment-accounts/payment-accounts.controller.ts#L109) | `PaymentAccountsController.recordTransaction` | `paymentAccountsService.recordTransaction` |
| `POST` | `/api/payment-accounts` | [myanflix-backend/src/payment-accounts/payment-accounts.controller.ts:120](../src/payment-accounts/payment-accounts.controller.ts#L120) | `PaymentAccountsController.create` | `paymentAccountsService.create` |
| `PATCH` | `/api/payment-accounts/:id` | [myanflix-backend/src/payment-accounts/payment-accounts.controller.ts:130](../src/payment-accounts/payment-accounts.controller.ts#L130) | `PaymentAccountsController.update` | `paymentAccountsService.update` |
| `DELETE` | `/api/payment-accounts/:id` | [myanflix-backend/src/payment-accounts/payment-accounts.controller.ts:141](../src/payment-accounts/payment-accounts.controller.ts#L141) | `PaymentAccountsController.remove` | `paymentAccountsService.remove` |
| `PATCH` | `/api/peak-users/additional` | [myanflix-backend/src/peak-users/peak-users.controller.ts:35](../src/peak-users/peak-users.controller.ts#L35) | `PeakUsersController.updateAdditional` | `peakUsersService.setAdditional` |
| `POST` | `/api/roles` | [myanflix-backend/src/roles/roles.controller.ts:54](../src/roles/roles.controller.ts#L54) | `RolesController.create` | `rolesService.create` |
| `PATCH` | `/api/roles/:id` | [myanflix-backend/src/roles/roles.controller.ts:63](../src/roles/roles.controller.ts#L63) | `RolesController.update` | `rolesService.update` |
| `PUT` | `/api/roles/:id/permissions` | [myanflix-backend/src/roles/roles.controller.ts:73](../src/roles/roles.controller.ts#L73) | `RolesController.replacePermissions` | `rolesService.replacePermissions` |
| `DELETE` | `/api/roles/:id` | [myanflix-backend/src/roles/roles.controller.ts:83](../src/roles/roles.controller.ts#L83) | `RolesController.remove` | `rolesService.remove` |
| `POST` | `/api/series` | [myanflix-backend/src/series/series.controller.ts:155](../src/series/series.controller.ts#L155) | `SeriesController.create` | `seriesService.create` |
| `PUT` | `/api/series/:id` | [myanflix-backend/src/series/series.controller.ts:162](../src/series/series.controller.ts#L162) | `SeriesController.update` | `seriesService.update` |
| `PATCH` | `/api/series/:id/status` | [myanflix-backend/src/series/series.controller.ts:180](../src/series/series.controller.ts#L180) | `SeriesController.updateStatus` | `authority.assertHas, seriesService.updateStatus` |
| `DELETE` | `/api/series/:id` | [myanflix-backend/src/series/series.controller.ts:210](../src/series/series.controller.ts#L210) | `SeriesController.remove` | `seriesService.remove` |
| `POST` | `/api/sms-gateway/device/heartbeat` | [myanflix-backend/src/sms-gateway/sms-gateway-device.controller.ts:65](../src/sms-gateway/sms-gateway-device.controller.ts#L65) | `SmsGatewayDeviceController.heartbeat` | `gateway.heartbeat` |
| `POST` | `/api/sms-gateway/device/jobs/:id/result` | [myanflix-backend/src/sms-gateway/sms-gateway-device.controller.ts:98](../src/sms-gateway/sms-gateway-device.controller.ts#L98) | `SmsGatewayDeviceController.result` | `gateway.recordResult` |
| `DELETE` | `/api/sms-gateway/binding` | [myanflix-backend/src/sms-gateway/sms-gateway-status.controller.ts:45](../src/sms-gateway/sms-gateway-status.controller.ts#L45) | `SmsGatewayStatusController.resetBinding` | `binding.reset` |
| `POST` | `/api/staff` | [myanflix-backend/src/staff/staff.controller.ts:40](../src/staff/staff.controller.ts#L40) | `StaffController.create` | `staffService.create` |
| `PATCH` | `/api/staff/:id` | [myanflix-backend/src/staff/staff.controller.ts:50](../src/staff/staff.controller.ts#L50) | `StaffController.update` | `staffService.updateStaffFields` |
| `PATCH` | `/api/staff/:id/password` | [myanflix-backend/src/staff/staff.controller.ts:65](../src/staff/staff.controller.ts#L65) | `StaffController.resetPassword` | `staffService.resetPassword` |
| `PATCH` | `/api/staff/:id/status` | [myanflix-backend/src/staff/staff.controller.ts:76](../src/staff/staff.controller.ts#L76) | `StaffController.updateStatus` | `staffService.updateStatus` |
| `DELETE` | `/api/staff/:id` | [myanflix-backend/src/staff/staff.controller.ts:87](../src/staff/staff.controller.ts#L87) | `StaffController.remove` | `staffService.remove` |
| `POST` | `/api/subscription-plans` | [myanflix-backend/src/subscriptions/subscription-plans.controller.ts:28](../src/subscriptions/subscription-plans.controller.ts#L28) | `SubscriptionPlansController.create` | `subscriptionsService.createPlan` |
| `PUT` | `/api/subscription-plans/:id` | [myanflix-backend/src/subscriptions/subscription-plans.controller.ts:35](../src/subscriptions/subscription-plans.controller.ts#L35) | `SubscriptionPlansController.update` | `subscriptionsService.updatePlan` |
| `POST` | `/api/subscriptions/subscribe` | [myanflix-backend/src/subscriptions/subscriptions.controller.ts:17](../src/subscriptions/subscriptions.controller.ts#L17) | `SubscriptionsController.subscribe` | `subscriptionsService.subscribe` |
| `POST` | `/api/subtitles` | [myanflix-backend/src/subtitles/subtitles.controller.ts:41](../src/subtitles/subtitles.controller.ts#L41) | `SubtitlesController.create` | `subtitlesService.create` |
| `PATCH` | `/api/subtitles/:id` | [myanflix-backend/src/subtitles/subtitles.controller.ts:69](../src/subtitles/subtitles.controller.ts#L69) | `SubtitlesController.update` | `subtitlesService.update` |
| `POST` | `/api/subtitles/:id/publish` | [myanflix-backend/src/subtitles/subtitles.controller.ts:86](../src/subtitles/subtitles.controller.ts#L86) | `SubtitlesController.publish` | `subtitlesService.republish` |
| `POST` | `/api/subtitles/publish` | [myanflix-backend/src/subtitles/subtitles.controller.ts:97](../src/subtitles/subtitles.controller.ts#L97) | `SubtitlesController.publishForMovie` | `subtitlesService.republishForMovie` |
| `PATCH` | `/api/subtitles/:id/set-default` | [myanflix-backend/src/subtitles/subtitles.controller.ts:107](../src/subtitles/subtitles.controller.ts#L107) | `SubtitlesController.setDefault` | `subtitlesService.setDefault` |
| `DELETE` | `/api/subtitles/:id` | [myanflix-backend/src/subtitles/subtitles.controller.ts:116](../src/subtitles/subtitles.controller.ts#L116) | `SubtitlesController.remove` | `subtitlesService.remove` |
| `POST` | `/api/tmdb/movies/:id/lookup` | [myanflix-backend/src/tmdb/tmdb.controller.ts:100](../src/tmdb/tmdb.controller.ts#L100) | `TmdbController.lookupMovie` | `lookup.requestLookup` |
| `POST` | `/api/tmdb/movies/:id/preview` | [myanflix-backend/src/tmdb/tmdb.controller.ts:111](../src/tmdb/tmdb.controller.ts#L111) | `TmdbController.previewMovie` | `fill.previewMovie` |
| `POST` | `/api/tmdb/movies/:id/apply` | [myanflix-backend/src/tmdb/tmdb.controller.ts:123](../src/tmdb/tmdb.controller.ts#L123) | `TmdbController.applyMovie` | `fill.applyMovie` |
| `POST` | `/api/tmdb/series` | [myanflix-backend/src/tmdb/tmdb.controller.ts:150](../src/tmdb/tmdb.controller.ts#L150) | `TmdbController.createSeries` | `fill.createSeries` |
| `POST` | `/api/tmdb/series/:id/preview` | [myanflix-backend/src/tmdb/tmdb.controller.ts:161](../src/tmdb/tmdb.controller.ts#L161) | `TmdbController.previewSeries` | `fill.previewSeries` |
| `POST` | `/api/tmdb/series/:id/apply` | [myanflix-backend/src/tmdb/tmdb.controller.ts:173](../src/tmdb/tmdb.controller.ts#L173) | `TmdbController.applySeries` | `fill.applySeries` |
| `PATCH` | `/api/tracking/comments/:id` | [myanflix-backend/src/tracking/tracking.controller.ts:57](../src/tracking/tracking.controller.ts#L57) | `TrackingController.moderateComment` | `trackingReadService.moderateComment` |
| `PATCH` | `/api/tracking/feedback/:id` | [myanflix-backend/src/tracking/tracking.controller.ts:75](../src/tracking/tracking.controller.ts#L75) | `TrackingController.updateFeedbackStatus` | `trackingReadService.updateFeedbackStatus` |
| `POST` | `/api/uploads/presign-batch` | [myanflix-backend/src/uploads/multipart-upload.controller.ts:30](../src/uploads/multipart-upload.controller.ts#L30) | `MultipartUploadController.presignBatch` | `multipartUploadService.presignBatch` |
| `POST` | `/api/uploads/multipart/init` | [myanflix-backend/src/uploads/multipart-upload.controller.ts:38](../src/uploads/multipart-upload.controller.ts#L38) | `MultipartUploadController.initMultipart` | `multipartUploadService.initMultipart` |
| `POST` | `/api/uploads/multipart/:sessionId/parts` | [myanflix-backend/src/uploads/multipart-upload.controller.ts:46](../src/uploads/multipart-upload.controller.ts#L46) | `MultipartUploadController.getPartUrls` | `multipartUploadService.getPartUrls` |
| `POST` | `/api/uploads/multipart/:sessionId/complete` | [myanflix-backend/src/uploads/multipart-upload.controller.ts:59](../src/uploads/multipart-upload.controller.ts#L59) | `MultipartUploadController.completeMultipart` | `multipartUploadService.completeMultipart` |
| `POST` | `/api/uploads/multipart/:sessionId/abort` | [myanflix-backend/src/uploads/multipart-upload.controller.ts:72](../src/uploads/multipart-upload.controller.ts#L72) | `MultipartUploadController.abortMultipart` | `multipartUploadService.abortMultipart` |
| `POST` | `/api/uploads/init` | [myanflix-backend/src/uploads/uploads.controller.ts:40](../src/uploads/uploads.controller.ts#L40) | `UploadsController.initUpload` | `uploadsService.initUpload` |
| `POST` | `/api/uploads/image` | [myanflix-backend/src/uploads/uploads.controller.ts:57](../src/uploads/uploads.controller.ts#L57) | `UploadsController.uploadImage` | `uploadsService.saveImage` |
| `POST` | `/api/uploads/:uploadId/chunk` | [myanflix-backend/src/uploads/uploads.controller.ts:88](../src/uploads/uploads.controller.ts#L88) | `UploadsController.uploadChunk` | `uploadsService.saveChunk` |
| `POST` | `/api/uploads/:uploadId/complete` | [myanflix-backend/src/uploads/uploads.controller.ts:106](../src/uploads/uploads.controller.ts#L106) | `UploadsController.completeUpload` | `uploadsService.completeUpload` |
| `POST` | `/api/uploads/:movieId/reprocess` | [myanflix-backend/src/uploads/uploads.controller.ts:115](../src/uploads/uploads.controller.ts#L115) | `UploadsController.reprocess` | `uploadsService.reprocessVideo` |
| `POST` | `/api/uploads/:movieId/finalize` | [myanflix-backend/src/uploads/uploads.controller.ts:135](../src/uploads/uploads.controller.ts#L135) | `UploadsController.finalize` | `uploadsService.finalizeExternalUpload` |
| `POST` | `/api/uploads/:movieId/replace-begin` | [myanflix-backend/src/uploads/uploads.controller.ts:154](../src/uploads/uploads.controller.ts#L154) | `UploadsController.replaceBegin` | `uploadsService.beginReplace` |
| `POST` | `/api/uploads/:movieId/finalize-replace` | [myanflix-backend/src/uploads/uploads.controller.ts:173](../src/uploads/uploads.controller.ts#L173) | `UploadsController.finalizeReplace` | `uploadsService.finalizeReplace` |
| `POST` | `/api/uploads/:movieId/replace-cancel` | [myanflix-backend/src/uploads/uploads.controller.ts:183](../src/uploads/uploads.controller.ts#L183) | `UploadsController.replaceCancel` | `uploadsService.cancelReplace` |
| `PATCH` | `/api/users/me` | [myanflix-backend/src/users/users.controller.ts:84](../src/users/users.controller.ts#L84) | `UsersController.updateMe` | `usersService.updateProfile, buildMeResponse` |
| `PATCH` | `/api/users/me/password` | [myanflix-backend/src/users/users.controller.ts:99](../src/users/users.controller.ts#L99) | `UsersController.changeMyPassword` | `usersService.changePassword` |
| `DELETE` | `/api/users/me` | [myanflix-backend/src/users/users.controller.ts:123](../src/users/users.controller.ts#L123) | `UsersController.deleteMe` | `usersService.deleteOwnAccount` |
| `POST` | `/api/users/me/avatar` | [myanflix-backend/src/users/users.controller.ts:135](../src/users/users.controller.ts#L135) | `UsersController.uploadMyAvatar` | `usersService.uploadAvatar, usersService.getWalletSummary, toResponse` |
| `DELETE` | `/api/users/me/avatar` | [myanflix-backend/src/users/users.controller.ts:155](../src/users/users.controller.ts#L155) | `UsersController.removeMyAvatar` | `usersService.removeAvatar, usersService.getWalletSummary, toResponse` |
| `POST` | `/api/users/:id/wallet-adjustments` | [myanflix-backend/src/users/users.controller.ts:254](../src/users/users.controller.ts#L254) | `UsersController.adjustWallet` | `walletAdjustmentsService.adjust` |
| `PATCH` | `/api/users/:id/role` | [myanflix-backend/src/users/users.controller.ts:273](../src/users/users.controller.ts#L273) | `UsersController.updateRole` | `usersService.updateRole, toResponse` |
| `PATCH` | `/api/users/:id/status` | [myanflix-backend/src/users/users.controller.ts:284](../src/users/users.controller.ts#L284) | `UsersController.updateStatus` | `usersService.updateStatus, toResponse` |
| `DELETE` | `/api/downloads/:movieId/:deviceId` | [myanflix-backend/src/videos/downloads.controller.ts:48](../src/videos/downloads.controller.ts#L48) | `DownloadsController.remove` | `inline` |
| `POST` | `/api/downloads/:movieId` | [myanflix-backend/src/videos/downloads.controller.ts:63](../src/videos/downloads.controller.ts#L63) | `DownloadsController.request` | `db.movie.findUnique, packages.prepare, storage.offlineUrl` |
| `PATCH` | `/api/videos/:movieId/watch-progress` | [myanflix-backend/src/videos/videos.controller.ts:117](../src/videos/videos.controller.ts#L117) | `VideosController.updateWatchProgress` | `videosService.recordWatchProgress` |
| `POST` | `/api/users/me/withdrawal-code` | [myanflix-backend/src/withdrawal-code/withdrawal-code.controller.ts:42](../src/withdrawal-code/withdrawal-code.controller.ts#L42) | `WithdrawalCodeController.create` | `withdrawalCode.create` |
| `POST` | `/api/users/me/withdrawal-code/verify` | [myanflix-backend/src/withdrawal-code/withdrawal-code.controller.ts:52](../src/withdrawal-code/withdrawal-code.controller.ts#L52) | `WithdrawalCodeController.verify` | `withdrawalCode.verify` |
| `PUT` | `/api/users/me/withdrawal-code` | [myanflix-backend/src/withdrawal-code/withdrawal-code.controller.ts:62](../src/withdrawal-code/withdrawal-code.controller.ts#L62) | `WithdrawalCodeController.change` | `withdrawalCode.change` |
| `POST` | `/api/users/me/withdrawal-code/reset/request` | [myanflix-backend/src/withdrawal-code/withdrawal-code.controller.ts:77](../src/withdrawal-code/withdrawal-code.controller.ts#L77) | `WithdrawalCodeController.requestReset` | `withdrawalCode.requestReset` |
| `POST` | `/api/users/me/withdrawal-code/reset/verify` | [myanflix-backend/src/withdrawal-code/withdrawal-code.controller.ts:84](../src/withdrawal-code/withdrawal-code.controller.ts#L84) | `WithdrawalCodeController.verifyReset` | `withdrawalCode.verifyReset` |
| `POST` | `/api/users/me/withdrawal-code/reset/confirm` | [myanflix-backend/src/withdrawal-code/withdrawal-code.controller.ts:94](../src/withdrawal-code/withdrawal-code.controller.ts#L94) | `WithdrawalCodeController.confirmReset` | `withdrawalCode.confirmReset` |
| `POST` | `/api/withdrawals` | [myanflix-backend/src/withdrawals/withdrawals.controller.ts:41](../src/withdrawals/withdrawals.controller.ts#L41) | `WithdrawalsController.create` | `withdrawalsService.create` |
| `PATCH` | `/api/withdrawals/:id/approve` | [myanflix-backend/src/withdrawals/withdrawals.controller.ts:85](../src/withdrawals/withdrawals.controller.ts#L85) | `WithdrawalsController.approve` | `withdrawalsService.approve` |
| `PATCH` | `/api/withdrawals/:id/reject` | [myanflix-backend/src/withdrawals/withdrawals.controller.ts:95](../src/withdrawals/withdrawals.controller.ts#L95) | `WithdrawalsController.reject` | `withdrawalsService.reject` |
| `PATCH` | `/api/withdrawals/:id/transfer-account` | [myanflix-backend/src/withdrawals/withdrawals.controller.ts:106](../src/withdrawals/withdrawals.controller.ts#L106) | `WithdrawalsController.updateTransferAccount` | `withdrawalsService.updateTransferAccount` |
| `PATCH` | `/api/withdrawals/:id/verification` | [myanflix-backend/src/withdrawals/withdrawals.controller.ts:118](../src/withdrawals/withdrawals.controller.ts#L118) | `WithdrawalsController.reviewVerification` | `withdrawalsService.reviewVerification` |

## Other HTTP routes (165)

| Verb | Route | Source | Handler | Direct calls |
|---|---|---|---|---|
| `GET` | `/api/actors` | [myanflix-backend/src/actors/actors.controller.ts:45](../src/actors/actors.controller.ts#L45) | `ActorsController.findAll` | `actorsService.findAll` |
| `GET` | `/api/actors/:id` | [myanflix-backend/src/actors/actors.controller.ts:69](../src/actors/actors.controller.ts#L69) | `ActorsController.findOne` | `actorsService.findByIdOrThrow` |
| `GET` | `/api/ads/admin/settings` | [myanflix-backend/src/ads/ads-admin.controller.ts:64](../src/ads/ads-admin.controller.ts#L64) | `AdsAdminController.getSettings` | `settings.get` |
| `GET` | `/api/ads/admin/analytics/overview` | [myanflix-backend/src/ads/ads-admin.controller.ts:79](../src/ads/ads-admin.controller.ts#L79) | `AdsAdminController.overview` | `analytics.overview` |
| `GET` | `/api/ads/admin/analytics/ads` | [myanflix-backend/src/ads/ads-admin.controller.ts:85](../src/ads/ads-admin.controller.ts#L85) | `AdsAdminController.perAd` | `analytics.ads` |
| `GET` | `/api/ads/admin/analytics/by-date` | [myanflix-backend/src/ads/ads-admin.controller.ts:91](../src/ads/ads-admin.controller.ts#L91) | `AdsAdminController.byDate` | `analytics.byDate` |
| `GET` | `/api/ads/admin` | [myanflix-backend/src/ads/ads-admin.controller.ts:97](../src/ads/ads-admin.controller.ts#L97) | `AdsAdminController.list` | `ads.list` |
| `GET` | `/api/ads/admin/:id` | [myanflix-backend/src/ads/ads-admin.controller.ts:112](../src/ads/ads-admin.controller.ts#L112) | `AdsAdminController.findOne` | `ads.findOne` |
| `GET` | `/api/analytics/overview` | [myanflix-backend/src/analytics/analytics.controller.ts:26](../src/analytics/analytics.controller.ts#L26) | `AnalyticsController.getOverview` | `analyticsService.getOverview, resolver.can` |
| `GET` | `/api/analytics/user-growth` | [myanflix-backend/src/analytics/analytics.controller.ts:33](../src/analytics/analytics.controller.ts#L33) | `AnalyticsController.getUserGrowth` | `analyticsService.getUserGrowthTrend` |
| `GET` | `/api/audit` | [myanflix-backend/src/audit/audit.controller.ts:26](../src/audit/audit.controller.ts#L26) | `AuditController.findAll` | `auditService.findAll` |
| `GET` | `/api/audit/catalogue` | [myanflix-backend/src/audit/audit.controller.ts:32](../src/audit/audit.controller.ts#L32) | `AuditController.getCatalogue` | `inline` |
| `GET` | `/api/audit/:id` | [myanflix-backend/src/audit/audit.controller.ts:37](../src/audit/audit.controller.ts#L37) | `AuditController.findOne` | `auditService.findOne` |
| `GET` | `/api/bank-events/binding` | [myanflix-backend/src/bank-events/bank-events-binding.controller.ts:40](../src/bank-events/bank-events-binding.controller.ts#L40) | `BankEventsBindingController.view` | `binding.view` |
| `GET` | `/api/bank-events/accounts` | [myanflix-backend/src/bank-events/bank-events.controller.ts:121](../src/bank-events/bank-events.controller.ts#L121) | `BankEventsController.accounts` | `bankEventsService.listActiveAccounts` |
| `GET` | `/api/withdrawals/:id/payout-preparation` | [myanflix-backend/src/bank-events/payout-preparation.controller.ts:117](../src/bank-events/payout-preparation.controller.ts#L117) | `AdminPayoutPreparationController.status` | `preparations.status` |
| `GET` | `/api/withdrawals/:id/payout-preparation/receipt` | [myanflix-backend/src/bank-events/payout-preparation.controller.ts:122](../src/bank-events/payout-preparation.controller.ts#L122) | `AdminPayoutPreparationController.receipt` | `preparations.receipt` |
| `GET` | `/api/bank-transactions` | [myanflix-backend/src/bank-transactions/bank-transactions.controller.ts:30](../src/bank-transactions/bank-transactions.controller.ts#L30) | `BankTransactionsController.findAll` | `bankTransactionsService.findAll` |
| `GET` | `/api/bank-transactions/devices` | [myanflix-backend/src/bank-transactions/bank-transactions.controller.ts:37](../src/bank-transactions/bank-transactions.controller.ts#L37) | `BankTransactionsController.devices` | `bankTransactionsService.listDevices` |
| `GET` | `/api/bank-transactions/:id` | [myanflix-backend/src/bank-transactions/bank-transactions.controller.ts:43](../src/bank-transactions/bank-transactions.controller.ts#L43) | `BankTransactionsController.findOne` | `bankTransactionsService.findOne` |
| `GET` | `/api/bank-transactions/:id/screenshot` | [myanflix-backend/src/bank-transactions/bank-transactions.controller.ts:53](../src/bank-transactions/bank-transactions.controller.ts#L53) | `BankTransactionsController.screenshot` | `bankTransactionsService.getScreenshot` |
| `GET` | `/api/book-authors` | [myanflix-backend/src/book-authors/book-authors.controller.ts:46](../src/book-authors/book-authors.controller.ts#L46) | `BookAuthorsController.findAll` | `bookAuthorsService.findAll` |
| `GET` | `/api/book-authors/:id` | [myanflix-backend/src/book-authors/book-authors.controller.ts:60](../src/book-authors/book-authors.controller.ts#L60) | `BookAuthorsController.findOne` | `bookAuthorsService.findByIdOrThrow` |
| `GET` | `/api/book-categories` | [myanflix-backend/src/book-categories/book-categories.controller.ts:35](../src/book-categories/book-categories.controller.ts#L35) | `BookCategoriesController.findAll` | `service.findAll` |
| `GET` | `/api/book-categories/:id` | [myanflix-backend/src/book-categories/book-categories.controller.ts:40](../src/book-categories/book-categories.controller.ts#L40) | `BookCategoriesController.findOne` | `service.findByIdOrThrow` |
| `GET` | `/api/books` | [myanflix-backend/src/books/books.controller.ts:74](../src/books/books.controller.ts#L74) | `BooksController.findAll` | `booksService.findAll` |
| `GET` | `/api/books/:id` | [myanflix-backend/src/books/books.controller.ts:93](../src/books/books.controller.ts#L93) | `BooksController.findOne` | `booksService.findByIdOrThrow` |
| `GET` | `/api/books/:id/editions/:editionId/contents` | [myanflix-backend/src/books/books.controller.ts:220](../src/books/books.controller.ts#L220) | `BooksController.getContents` | `booksService.getContents` |
| `GET` | `/api/books/:id/editions/:editionId/parts` | [myanflix-backend/src/books/books.controller.ts:238](../src/books/books.controller.ts#L238) | `BooksController.getParts` | `booksService.getParts` |
| `GET` | `/api/books/:id/editions/:editionId/chapters/:chapterId/processing-status` | [myanflix-backend/src/books/books.controller.ts:330](../src/books/books.controller.ts#L330) | `BooksController.getProcessingStatus` | `booksService.getProcessingStatus` |
| `GET` | `/api/books/:id/editions/:editionId/chapters` | [myanflix-backend/src/books/books.controller.ts:345](../src/books/books.controller.ts#L345) | `BooksController.getChapters` | `booksService.getChapters` |
| `GET` | `/api/books/:id/editions/:editionId/chapters/:chapterId` | [myanflix-backend/src/books/books.controller.ts:391](../src/books/books.controller.ts#L391) | `BooksController.getChapter` | `booksService.getChapterOrThrow` |
| `GET` | `/api/books/:id/editions/:editionId/chapters/:chapterId/sections` | [myanflix-backend/src/books/books.controller.ts:445](../src/books/books.controller.ts#L445) | `BooksController.getSections` | `booksService.getSections` |
| `GET` | `/api/books/:id/editions/:editionId/chapters/:chapterId/pages` | [myanflix-backend/src/books/books.controller.ts:554](../src/books/books.controller.ts#L554) | `BooksController.getPages` | `booksService.getPages, minioService.signedPlaybackUrl` |
| `GET` | `/api/books/:id/editions/:editionId/reading-progress` | [myanflix-backend/src/books/books.controller.ts:582](../src/books/books.controller.ts#L582) | `BooksController.getReadingProgress` | `booksService.getReadingProgress, readingProgressPayload` |
| `GET` | `/api/categories` | [myanflix-backend/src/categories/categories.controller.ts:26](../src/categories/categories.controller.ts#L26) | `CategoriesController.findAll` | `categoriesService.findAll` |
| `GET` | `/api/categories/:id` | [myanflix-backend/src/categories/categories.controller.ts:31](../src/categories/categories.controller.ts#L31) | `CategoriesController.findOne` | `categoriesService.findByIdOrThrow` |
| `GET` | `/api/comments` | [myanflix-backend/src/comments/comments.controller.ts:35](../src/comments/comments.controller.ts#L35) | `CommentsController.findForTitle` | `commentsService.findForTitle` |
| `GET` | `/api/comments/:id/replies` | [myanflix-backend/src/comments/comments.controller.ts:45](../src/comments/comments.controller.ts#L45) | `CommentsController.findReplies` | `commentsService.findReplies` |
| `GET` | `/api/deposits/me` | [myanflix-backend/src/deposits/deposits.controller.ts:47](../src/deposits/deposits.controller.ts#L47) | `DepositsController.findMine` | `depositsService.findAllForUser` |
| `GET` | `/api/deposits` | [myanflix-backend/src/deposits/deposits.controller.ts:55](../src/deposits/deposits.controller.ts#L55) | `DepositsController.findAll` | `depositsService.findAllAdmin` |
| `GET` | `/api/deposits/stats` | [myanflix-backend/src/deposits/deposits.controller.ts:67](../src/deposits/deposits.controller.ts#L67) | `DepositsController.getStats` | `depositsService.getAdminStats` |
| `GET` | `/api/deposits/manual/users` | [myanflix-backend/src/deposits/deposits.controller.ts:80](../src/deposits/deposits.controller.ts#L80) | `DepositsController.lookupUsersForManualDeposit` | `depositsService.lookupUsersForManualDeposit` |
| `GET` | `/api/deposits/:id` | [myanflix-backend/src/deposits/deposits.controller.ts:92](../src/deposits/deposits.controller.ts#L92) | `DepositsController.findOne` | `depositsService.findOneAdmin` |
| `GET` | `/api/deposits/:id/bank-screenshot` | [myanflix-backend/src/deposits/deposits.controller.ts:160](../src/deposits/deposits.controller.ts#L160) | `DepositsController.bankScreenshot` | `depositsService.getBankScreenshot` |
| `GET` | `/api/finance-settings` | [myanflix-backend/src/finance-settings/finance-settings.controller.ts:20](../src/finance-settings/finance-settings.controller.ts#L20) | `FinanceSettingsController.get` | `financeSettingsService.getOrCreate` |
| `GET` | `/api/finance/dashboard` | [myanflix-backend/src/finance/finance.controller.ts:12](../src/finance/finance.controller.ts#L12) | `FinanceController.getDashboard` | `financeService.getDashboard` |
| `GET` | `/api/finance/revenue-trend` | [myanflix-backend/src/finance/finance.controller.ts:17](../src/finance/finance.controller.ts#L17) | `FinanceController.getRevenueTrend` | `financeService.getRevenueTrend` |
| `GET` | `/api/health` | [myanflix-backend/src/health/health.controller.ts:29](../src/health/health.controller.ts#L29) | `HealthController.getHealth` | `health.databaseReachable` |
| `GET` | `/api/home/showcase` | [myanflix-backend/src/home/home.controller.ts:49](../src/home/home.controller.ts#L49) | `HomeController.getShowcase` | `showcase.getShowcase` |
| `GET` | `/api/home/promos` | [myanflix-backend/src/home/home.controller.ts:55](../src/home/home.controller.ts#L55) | `HomeController.list` | `promos.list` |
| `GET` | `/api/home/promos/:id` | [myanflix-backend/src/home/home.controller.ts:62](../src/home/home.controller.ts#L62) | `HomeController.findOne` | `promos.findOne` |
| `GET` | `/api/home/settings` | [myanflix-backend/src/home/home.controller.ts:111](../src/home/home.controller.ts#L111) | `HomeController.getSettings` | `promos.getSettings` |
| `GET` | `/api/levels` | [myanflix-backend/src/levels/levels.controller.ts:39](../src/levels/levels.controller.ts#L39) | `LevelsController.findEnabled` | `service.findEnabled` |
| `GET` | `/api/levels/all` | [myanflix-backend/src/levels/levels.controller.ts:44](../src/levels/levels.controller.ts#L44) | `LevelsController.findAll` | `service.findAll` |
| `GET` | `/api/lottery/admin/analytics/overview` | [myanflix-backend/src/lottery/analytics/lottery-analytics-admin.controller.ts:27](../src/lottery/analytics/lottery-analytics-admin.controller.ts#L27) | `LotteryAnalyticsAdminController.overview` | `analytics.overview` |
| `GET` | `/api/lottery/admin/analytics/activity` | [myanflix-backend/src/lottery/analytics/lottery-analytics-admin.controller.ts:33](../src/lottery/analytics/lottery-analytics-admin.controller.ts#L33) | `LotteryAnalyticsAdminController.activity` | `analytics.activity` |
| `GET` | `/api/lottery/admin/analytics/numbers` | [myanflix-backend/src/lottery/analytics/lottery-analytics-admin.controller.ts:39](../src/lottery/analytics/lottery-analytics-admin.controller.ts#L39) | `LotteryAnalyticsAdminController.numbers` | `analytics.numbers` |
| `GET` | `/api/lottery/admin/analytics/numbers/across` | [myanflix-backend/src/lottery/analytics/lottery-analytics-admin.controller.ts:46](../src/lottery/analytics/lottery-analytics-admin.controller.ts#L46) | `LotteryAnalyticsAdminController.numbersAcross` | `analytics.numbersAcross` |
| `GET` | `/api/lottery/admin/analytics/frequency` | [myanflix-backend/src/lottery/analytics/lottery-analytics-admin.controller.ts:52](../src/lottery/analytics/lottery-analytics-admin.controller.ts#L52) | `LotteryAnalyticsAdminController.frequency` | `analytics.frequency` |
| `GET` | `/api/lottery/admin/analytics/heatmap` | [myanflix-backend/src/lottery/analytics/lottery-analytics-admin.controller.ts:59](../src/lottery/analytics/lottery-analytics-admin.controller.ts#L59) | `LotteryAnalyticsAdminController.heatmap` | `analytics.heatmap` |
| `GET` | `/api/lottery/admin/analytics/before-close` | [myanflix-backend/src/lottery/analytics/lottery-analytics-admin.controller.ts:65](../src/lottery/analytics/lottery-analytics-admin.controller.ts#L65) | `LotteryAnalyticsAdminController.beforeClose` | `analytics.beforeClose` |
| `GET` | `/api/lottery/admin/analytics/draws` | [myanflix-backend/src/lottery/analytics/lottery-analytics-admin.controller.ts:71](../src/lottery/analytics/lottery-analytics-admin.controller.ts#L71) | `LotteryAnalyticsAdminController.draws` | `analytics.draws` |
| `GET` | `/api/lottery/admin/claims` | [myanflix-backend/src/lottery/claims/lottery-claims-admin.controller.ts:37](../src/lottery/claims/lottery-claims-admin.controller.ts#L37) | `LotteryClaimsAdminController.list` | `claims.list` |
| `GET` | `/api/lottery/admin/claims/summary` | [myanflix-backend/src/lottery/claims/lottery-claims-admin.controller.ts:43](../src/lottery/claims/lottery-claims-admin.controller.ts#L43) | `LotteryClaimsAdminController.summary` | `claims.summary` |
| `GET` | `/api/lottery/admin/claims/:id` | [myanflix-backend/src/lottery/claims/lottery-claims-admin.controller.ts:49](../src/lottery/claims/lottery-claims-admin.controller.ts#L49) | `LotteryClaimsAdminController.detail` | `claims.detail` |
| `GET` | `/api/lottery/claims` | [myanflix-backend/src/lottery/claims/lottery-claims.controller.ts:26](../src/lottery/claims/lottery-claims.controller.ts#L26) | `LotteryClaimsController.listMine` | `claims.listMine` |
| `GET` | `/api/lottery/claims/draws/:drawNo` | [myanflix-backend/src/lottery/claims/lottery-claims.controller.ts:34](../src/lottery/claims/lottery-claims.controller.ts#L34) | `LotteryClaimsController.drawView` | `claims.drawView` |
| `GET` | `/api/lottery/admin/draws` | [myanflix-backend/src/lottery/lottery-draws-admin.controller.ts:40](../src/lottery/lottery-draws-admin.controller.ts#L40) | `LotteryDrawsAdminController.list` | `draws.list` |
| `GET` | `/api/lottery/admin/draws/:id` | [myanflix-backend/src/lottery/lottery-draws-admin.controller.ts:55](../src/lottery/lottery-draws-admin.controller.ts#L55) | `LotteryDrawsAdminController.findOne` | `draws.findOne` |
| `GET` | `/api/lottery/admin/draws/:id/tickets` | [myanflix-backend/src/lottery/lottery-draws-admin.controller.ts:124](../src/lottery/lottery-draws-admin.controller.ts#L124) | `LotteryDrawsAdminController.listTickets` | `draws.listTickets` |
| `GET` | `/api/lottery/draws/current` | [myanflix-backend/src/lottery/lottery-draws.controller.ts:29](../src/lottery/lottery-draws.controller.ts#L29) | `LotteryDrawsController.current` | `draws.current` |
| `GET` | `/api/lottery/draws` | [myanflix-backend/src/lottery/lottery-draws.controller.ts:35](../src/lottery/lottery-draws.controller.ts#L35) | `LotteryDrawsController.list` | `draws.listPublic` |
| `GET` | `/api/lottery/draws/:drawNo` | [myanflix-backend/src/lottery/lottery-draws.controller.ts:41](../src/lottery/lottery-draws.controller.ts#L41) | `LotteryDrawsController.findOne` | `draws.findPublic` |
| `GET` | `/api/lottery/admin/dreams` | [myanflix-backend/src/lottery/lottery-dreams-admin.controller.ts:45](../src/lottery/lottery-dreams-admin.controller.ts#L45) | `LotteryDreamsAdminController.list` | `dreams.listAdmin` |
| `GET` | `/api/lottery/admin/dreams/export` | [myanflix-backend/src/lottery/lottery-dreams-admin.controller.ts:52](../src/lottery/lottery-dreams-admin.controller.ts#L52) | `LotteryDreamsAdminController.export` | `dreams.export` |
| `GET` | `/api/lottery/dreams` | [myanflix-backend/src/lottery/lottery-dreams.controller.ts:17](../src/lottery/lottery-dreams.controller.ts#L17) | `LotteryDreamsController.list` | `dreams.listPublic` |
| `GET` | `/api/lottery/dreams/:book/:number` | [myanflix-backend/src/lottery/lottery-dreams.controller.ts:24](../src/lottery/lottery-dreams.controller.ts#L24) | `LotteryDreamsController.findOne` | `dreams.findPublic` |
| `GET` | `/api/lottery/purchases` | [myanflix-backend/src/lottery/lottery-purchases.controller.ts:29](../src/lottery/lottery-purchases.controller.ts#L29) | `LotteryPurchasesController.list` | `purchases.list` |
| `GET` | `/api/lottery/purchases/:ref` | [myanflix-backend/src/lottery/lottery-purchases.controller.ts:37](../src/lottery/lottery-purchases.controller.ts#L37) | `LotteryPurchasesController.findOne` | `purchases.findOne` |
| `GET` | `/api/lottery/admin/settings` | [myanflix-backend/src/lottery/lottery-settings-admin.controller.ts:20](../src/lottery/lottery-settings-admin.controller.ts#L20) | `LotterySettingsAdminController.get` | `settings.get` |
| `GET` | `/api/lottery/tickets` | [myanflix-backend/src/lottery/lottery-tickets.controller.ts:16](../src/lottery/lottery-tickets.controller.ts#L16) | `LotteryTicketsController.list` | `tickets.list` |
| `GET` | `/api/lottery/tickets/:ticketNo` | [myanflix-backend/src/lottery/lottery-tickets.controller.ts:24](../src/lottery/lottery-tickets.controller.ts#L24) | `LotteryTicketsController.findOne` | `tickets.findOne` |
| `GET` | `/api/lottery/admin/draws/:id/publish-preview` | [myanflix-backend/src/lottery/results/lottery-publish-admin.controller.ts:37](../src/lottery/results/lottery-publish-admin.controller.ts#L37) | `LotteryPublishAdminController.preview` | `publish.preview` |
| `GET` | `/api/lottery/admin/draws/:id/winners` | [myanflix-backend/src/lottery/results/lottery-publish-admin.controller.ts:58](../src/lottery/results/lottery-publish-admin.controller.ts#L58) | `LotteryPublishAdminController.listWinners` | `publish.listWinners` |
| `GET` | `/api/lottery/admin/draws/:id/results` | [myanflix-backend/src/lottery/results/lottery-results-admin.controller.ts:33](../src/lottery/results/lottery-results-admin.controller.ts#L33) | `LotteryResultsAdminController.get` | `results.get` |
| `GET` | `/api/lottery/admin/settings/results-test` | [myanflix-backend/src/lottery/results/lottery-results-admin.controller.ts:62](../src/lottery/results/lottery-results-admin.controller.ts#L62) | `LotteryResultsAdminController.testSource` | `results.testSource` |
| `GET` | `/api/lottery/results` | [myanflix-backend/src/lottery/results/lottery-results.controller.ts:20](../src/lottery/results/lottery-results.controller.ts#L20) | `LotteryResultsController.list` | `results.list` |
| `GET` | `/api/lottery/draws/:drawNo/results` | [myanflix-backend/src/lottery/results/lottery-results.controller.ts:26](../src/lottery/results/lottery-results.controller.ts#L26) | `LotteryResultsController.findOne` | `results.findByDrawNo` |
| `GET` | `/api/lottery/draws/:drawNo/winners` | [myanflix-backend/src/lottery/results/lottery-results.controller.ts:32](../src/lottery/results/lottery-results.controller.ts#L32) | `LotteryResultsController.winners` | `results.winners` |
| `GET` | `/api/lottery/lucky-draws` | [myanflix-backend/src/lucky-draw/lucky.controller.ts:26](../src/lucky-draw/lucky.controller.ts#L26) | `LuckyController.list` | `service.list` |
| `GET` | `/api/lottery/lucky-draws/results` | [myanflix-backend/src/lucky-draw/lucky.controller.ts:29](../src/lucky-draw/lucky.controller.ts#L29) | `LuckyController.results` | `service.list` |
| `GET` | `/api/lottery/lucky-draws/mine` | [myanflix-backend/src/lucky-draw/lucky.controller.ts:32](../src/lucky-draw/lucky.controller.ts#L32) | `LuckyController.mine` | `service.list` |
| `GET` | `/api/lottery/lucky-draws/:id` | [myanflix-backend/src/lucky-draw/lucky.controller.ts:38](../src/lucky-draw/lucky.controller.ts#L38) | `LuckyController.detail` | `service.detail` |
| `GET` | `/api/lottery/admin/lucky-draws` | [myanflix-backend/src/lucky-draw/lucky.controller.ts:57](../src/lucky-draw/lucky.controller.ts#L57) | `LuckyAdminController.list` | `service.list` |
| `GET` | `/api/lottery/admin/lucky-draws/:id` | [myanflix-backend/src/lucky-draw/lucky.controller.ts:66](../src/lucky-draw/lucky.controller.ts#L66) | `LuckyAdminController.detail` | `service.adminDetail` |
| `GET` | `/api/lottery/admin/lucky-draws/:id/tickets` | [myanflix-backend/src/lucky-draw/lucky.controller.ts:71](../src/lucky-draw/lucky.controller.ts#L71) | `LuckyAdminController.tickets` | `service.tickets` |
| `GET` | `/api/movies` | [myanflix-backend/src/movies/movies.controller.ts:58](../src/movies/movies.controller.ts#L58) | `MoviesController.findAll` | `moviesService.findAll` |
| `GET` | `/api/movies/facets` | [myanflix-backend/src/movies/movies.controller.ts:88](../src/movies/movies.controller.ts#L88) | `MoviesController.getFacets` | `moviesService.getFacets` |
| `GET` | `/api/movies/most-purchased` | [myanflix-backend/src/movies/movies.controller.ts:95](../src/movies/movies.controller.ts#L95) | `MoviesController.getMostPurchased` | `moviesService.getMostPurchased` |
| `GET` | `/api/movies/recommendations` | [myanflix-backend/src/movies/movies.controller.ts:104](../src/movies/movies.controller.ts#L104) | `MoviesController.getRecommendations` | `moviesService.getRecommendations` |
| `GET` | `/api/movies/:id` | [myanflix-backend/src/movies/movies.controller.ts:123](../src/movies/movies.controller.ts#L123) | `MoviesController.findOne` | `moviesService.findByIdOrThrow` |
| `GET` | `/api/notifications` | [myanflix-backend/src/notifications/notifications.controller.ts:26](../src/notifications/notifications.controller.ts#L26) | `NotificationsController.findMine` | `notificationsService.findAllForUser` |
| `GET` | `/api/notifications/unread-count` | [myanflix-backend/src/notifications/notifications.controller.ts:34](../src/notifications/notifications.controller.ts#L34) | `NotificationsController.getUnreadCount` | `notificationsService.getUnreadCount` |
| `GET` | `/api/payment-accounts` | [myanflix-backend/src/payment-accounts/payment-accounts.controller.ts:40](../src/payment-accounts/payment-accounts.controller.ts#L40) | `PaymentAccountsController.findAll` | `paymentAccountsService.findAll` |
| `GET` | `/api/payment-accounts/types` | [myanflix-backend/src/payment-accounts/payment-accounts.controller.ts:46](../src/payment-accounts/payment-accounts.controller.ts#L46) | `PaymentAccountsController.findTypes` | `paymentAccountsService.getTypes` |
| `GET` | `/api/payment-accounts/transactions` | [myanflix-backend/src/payment-accounts/payment-accounts.controller.ts:83](../src/payment-accounts/payment-accounts.controller.ts#L83) | `PaymentAccountsController.findAllTransactions` | `paymentAccountsService.getAllTransactions` |
| `GET` | `/api/payment-accounts/:id` | [myanflix-backend/src/payment-accounts/payment-accounts.controller.ts:90](../src/payment-accounts/payment-accounts.controller.ts#L90) | `PaymentAccountsController.findOne` | `paymentAccountsService.findOne` |
| `GET` | `/api/payment-accounts/:id/transactions` | [myanflix-backend/src/payment-accounts/payment-accounts.controller.ts:98](../src/payment-accounts/payment-accounts.controller.ts#L98) | `PaymentAccountsController.findTransactions` | `paymentAccountsService.getTransactions` |
| `GET` | `/api/peak-users` | [myanflix-backend/src/peak-users/peak-users.controller.ts:23](../src/peak-users/peak-users.controller.ts#L23) | `PeakUsersController.getPublicTotal` | `peakUsersService.getPublicTotal` |
| `GET` | `/api/peak-users/admin` | [myanflix-backend/src/peak-users/peak-users.controller.ts:28](../src/peak-users/peak-users.controller.ts#L28) | `PeakUsersController.getAdminView` | `peakUsersService.getAdminView` |
| `GET` | `/api/roles` | [myanflix-backend/src/roles/roles.controller.ts:35](../src/roles/roles.controller.ts#L35) | `RolesController.findAll` | `rolesService.findAll` |
| `GET` | `/api/roles/catalogue` | [myanflix-backend/src/roles/roles.controller.ts:42](../src/roles/roles.controller.ts#L42) | `RolesController.getCatalogue` | `rolesService.getCatalogue` |
| `GET` | `/api/roles/:id` | [myanflix-backend/src/roles/roles.controller.ts:48](../src/roles/roles.controller.ts#L48) | `RolesController.findOne` | `rolesService.findOne` |
| `GET` | `/api/series` | [myanflix-backend/src/series/series.controller.ts:53](../src/series/series.controller.ts#L53) | `SeriesController.findAll` | `seriesService.findAll` |
| `GET` | `/api/series/facets` | [myanflix-backend/src/series/series.controller.ts:69](../src/series/series.controller.ts#L69) | `SeriesController.getFacets` | `seriesService.getFacets` |
| `GET` | `/api/series/episodes` | [myanflix-backend/src/series/series.controller.ts:80](../src/series/series.controller.ts#L80) | `SeriesController.findEpisodes` | `seriesService.findEpisodesForAdmin` |
| `GET` | `/api/series/episodes/count` | [myanflix-backend/src/series/series.controller.ts:98](../src/series/series.controller.ts#L98) | `SeriesController.countEpisodes` | `seriesService.countEpisodesForAdmin` |
| `GET` | `/api/series/:id` | [myanflix-backend/src/series/series.controller.ts:107](../src/series/series.controller.ts#L107) | `SeriesController.findOne` | `seriesService.getForViewer` |
| `GET` | `/api/series/:id/seasons` | [myanflix-backend/src/series/series.controller.ts:118](../src/series/series.controller.ts#L118) | `SeriesController.getSeasons` | `seriesService.getSeasons` |
| `GET` | `/api/series/:id/episodes` | [myanflix-backend/src/series/series.controller.ts:127](../src/series/series.controller.ts#L127) | `SeriesController.getEpisodes` | `seriesService.getEpisodes` |
| `GET` | `/api/series/:id/player-episodes` | [myanflix-backend/src/series/series.controller.ts:147](../src/series/series.controller.ts#L147) | `SeriesController.getPlayerEpisodes` | `seriesService.getPlayerEpisodes` |
| `GET` | `/api/sms-gateway/device/jobs` | [myanflix-backend/src/sms-gateway/sms-gateway-device.controller.ts:76](../src/sms-gateway/sms-gateway-device.controller.ts#L76) | `SmsGatewayDeviceController.jobs` | `gateway.pollJobs` |
| `GET` | `/api/sms-gateway/status` | [myanflix-backend/src/sms-gateway/sms-gateway-status.controller.ts:38](../src/sms-gateway/sms-gateway-status.controller.ts#L38) | `SmsGatewayStatusController.status` | `gateway.status` |
| `GET` | `/api/staff` | [myanflix-backend/src/staff/staff.controller.ts:33](../src/staff/staff.controller.ts#L33) | `StaffController.findAll` | `staffService.findAll` |
| `GET` | `/api/subscription-plans` | [myanflix-backend/src/subscriptions/subscription-plans.controller.ts:23](../src/subscriptions/subscription-plans.controller.ts#L23) | `SubscriptionPlansController.findAll` | `subscriptionsService.findAllPlans` |
| `GET` | `/api/subscriptions/me` | [myanflix-backend/src/subscriptions/subscriptions.controller.ts:12](../src/subscriptions/subscriptions.controller.ts#L12) | `SubscriptionsController.getMyStatus` | `subscriptionsService.getMyStatus` |
| `GET` | `/api/subtitles` | [myanflix-backend/src/subtitles/subtitles.controller.ts:63](../src/subtitles/subtitles.controller.ts#L63) | `SubtitlesController.findAllForVideo` | `subtitlesService.findAllForVideo` |
| `GET` | `/api/tmdb/status` | [myanflix-backend/src/tmdb/tmdb.controller.ts:74](../src/tmdb/tmdb.controller.ts#L74) | `TmdbController.getStatus` | `status.get` |
| `GET` | `/api/tmdb/search/movie` | [myanflix-backend/src/tmdb/tmdb.controller.ts:80](../src/tmdb/tmdb.controller.ts#L80) | `TmdbController.searchMovies` | `search.searchMovies` |
| `GET` | `/api/tmdb/search/tv` | [myanflix-backend/src/tmdb/tmdb.controller.ts:86](../src/tmdb/tmdb.controller.ts#L86) | `TmdbController.searchTv` | `search.searchTv` |
| `GET` | `/api/tmdb/movies/state` | [myanflix-backend/src/tmdb/tmdb.controller.ts:93](../src/tmdb/tmdb.controller.ts#L93) | `TmdbController.movieStates` | `state.movieStates` |
| `GET` | `/api/tmdb/series/:id/state` | [myanflix-backend/src/tmdb/tmdb.controller.ts:143](../src/tmdb/tmdb.controller.ts#L143) | `TmdbController.seriesState` | `state.seriesState` |
| `GET` | `/api/tracking/comments` | [myanflix-backend/src/tracking/tracking.controller.ts:48](../src/tracking/tracking.controller.ts#L48) | `TrackingController.comments` | `trackingReadService.comments` |
| `GET` | `/api/tracking/feedback` | [myanflix-backend/src/tracking/tracking.controller.ts:67](../src/tracking/tracking.controller.ts#L67) | `TrackingController.feedback` | `trackingReadService.feedback` |
| `GET` | `/api/tracking/active-users` | [myanflix-backend/src/tracking/tracking.controller.ts:85](../src/tracking/tracking.controller.ts#L85) | `TrackingController.activeUsers` | `trackingReadService.activeUsers` |
| `GET` | `/api/tracking/watch-time` | [myanflix-backend/src/tracking/tracking.controller.ts:93](../src/tracking/tracking.controller.ts#L93) | `TrackingController.watchTime` | `trackingReadService.watchTime` |
| `GET` | `/api/tracking/searches/recent` | [myanflix-backend/src/tracking/tracking.controller.ts:102](../src/tracking/tracking.controller.ts#L102) | `TrackingController.recentSearches` | `trackingReadService.recentSearches` |
| `GET` | `/api/tracking/searches` | [myanflix-backend/src/tracking/tracking.controller.ts:110](../src/tracking/tracking.controller.ts#L110) | `TrackingController.topSearches` | `trackingReadService.topSearches` |
| `GET` | `/api/tracking/sessions` | [myanflix-backend/src/tracking/tracking.controller.ts:115](../src/tracking/tracking.controller.ts#L115) | `TrackingController.sessions` | `trackingReadService.sessions` |
| `GET` | `/api/tracking/sessions/:userId` | [myanflix-backend/src/tracking/tracking.controller.ts:123](../src/tracking/tracking.controller.ts#L123) | `TrackingController.userSessions` | `trackingReadService.userSessions` |
| `GET` | `/api/transactions` | [myanflix-backend/src/transactions/transactions.controller.ts:13](../src/transactions/transactions.controller.ts#L13) | `TransactionsController.findAll` | `transactionsService.findAll` |
| `GET` | `/api/users/me` | [myanflix-backend/src/users/users.controller.ts:68](../src/users/users.controller.ts#L68) | `UsersController.getMe` | `buildMeResponse` |
| `GET` | `/api/users/me/level` | [myanflix-backend/src/users/users.controller.ts:170](../src/users/users.controller.ts#L170) | `UsersController.getMyLevel` | `levelsService.getUserLevelStatus` |
| `GET` | `/api/users` | [myanflix-backend/src/users/users.controller.ts:176](../src/users/users.controller.ts#L176) | `UsersController.findAll` | `usersService.findAll, levelsService.getLevelsForUsers, toResponse` |
| `GET` | `/api/users/relationships` | [myanflix-backend/src/users/users.controller.ts:205](../src/users/users.controller.ts#L205) | `UsersController.getRelationships` | `userRelationshipsService.getNetwork` |
| `GET` | `/api/users/:id` | [myanflix-backend/src/users/users.controller.ts:211](../src/users/users.controller.ts#L211) | `UsersController.findOne` | `usersService.findByIdOrThrow, usersService.getWalletSummary, toResponse` |
| `GET` | `/api/users/:id/purchases` | [myanflix-backend/src/users/users.controller.ts:221](../src/users/users.controller.ts#L221) | `UsersController.getPurchases` | `moviesService.getPurchasesForUser` |
| `GET` | `/api/users/:id/watch-history` | [myanflix-backend/src/users/users.controller.ts:230](../src/users/users.controller.ts#L230) | `UsersController.getWatchHistory` | `videosService.getWatchHistoryForUser` |
| `GET` | `/api/users/:id/level` | [myanflix-backend/src/users/users.controller.ts:240](../src/users/users.controller.ts#L240) | `UsersController.getUserLevel` | `usersService.findByIdOrThrow, levelsService.getUserLevelStatus` |
| `GET` | `/api/users/:id/wallet-adjustments` | [myanflix-backend/src/users/users.controller.ts:264](../src/users/users.controller.ts#L264) | `UsersController.getWalletAdjustments` | `walletAdjustmentsService.list` |
| `GET` | `/api/downloads/me` | [myanflix-backend/src/videos/downloads.controller.ts:36](../src/videos/downloads.controller.ts#L36) | `DownloadsController.list` | `db.offlineDownload.findMany` |
| `GET` | `/api/videos/me/watch-history` | [myanflix-backend/src/videos/videos.controller.ts:43](../src/videos/videos.controller.ts#L43) | `VideosController.getMyWatchHistory` | `videosService.getWatchHistoryForUser` |
| `GET` | `/api/videos/status/:movieId` | [myanflix-backend/src/videos/videos.controller.ts:53](../src/videos/videos.controller.ts#L53) | `VideosController.getStatus` | `videosService.getLatestStatusForMovie` |
| `GET` | `/api/videos/:movieId/diagnose` | [myanflix-backend/src/videos/videos.controller.ts:70](../src/videos/videos.controller.ts#L70) | `VideosController.diagnose` | `videoDiagnosisService.diagnose` |
| `GET` | `/api/videos/:movieId/stream` | [myanflix-backend/src/videos/videos.controller.ts:95](../src/videos/videos.controller.ts#L95) | `VideosController.getStream` | `videosService.getStreamInfo` |
| `GET` | `/api/videos/:movieId/watch-progress` | [myanflix-backend/src/videos/videos.controller.ts:109](../src/videos/videos.controller.ts#L109) | `VideosController.getWatchProgress` | `videosService.getWatchProgress` |
| `GET` | `/api/wallet` | [myanflix-backend/src/wallet/wallet.controller.ts:12](../src/wallet/wallet.controller.ts#L12) | `WalletController.getWallet` | `walletService.getByUserId` |
| `GET` | `/api/wallet/transactions` | [myanflix-backend/src/wallet/wallet.controller.ts:18](../src/wallet/wallet.controller.ts#L18) | `WalletController.getTransactions` | `walletService.getTransactions` |
| `GET` | `/api/users/me/withdrawal-code` | [myanflix-backend/src/withdrawal-code/withdrawal-code.controller.ts:36](../src/withdrawal-code/withdrawal-code.controller.ts#L36) | `WithdrawalCodeController.status` | `withdrawalCode.getStatus` |
| `GET` | `/api/withdrawals/me` | [myanflix-backend/src/withdrawals/withdrawals.controller.ts:50](../src/withdrawals/withdrawals.controller.ts#L50) | `WithdrawalsController.findMine` | `withdrawalsService.findAllForUser` |
| `GET` | `/api/withdrawals` | [myanflix-backend/src/withdrawals/withdrawals.controller.ts:58](../src/withdrawals/withdrawals.controller.ts#L58) | `WithdrawalsController.findAll` | `withdrawalsService.findAllAdmin` |
| `GET` | `/api/withdrawals/stats` | [myanflix-backend/src/withdrawals/withdrawals.controller.ts:70](../src/withdrawals/withdrawals.controller.ts#L70) | `WithdrawalsController.getStats` | `withdrawalsService.getAdminStats` |
| `GET` | `/api/withdrawals/:id` | [myanflix-backend/src/withdrawals/withdrawals.controller.ts:78](../src/withdrawals/withdrawals.controller.ts#L78) | `WithdrawalsController.findOne` | `withdrawalsService.findOneAdmin` |
| `GET` | `/api/withdrawals/:id/bank-screenshot` | [myanflix-backend/src/withdrawals/withdrawals.controller.ts:130](../src/withdrawals/withdrawals.controller.ts#L130) | `WithdrawalsController.bankScreenshot` | `withdrawalsService.getBankScreenshot` |

## Scheduled and event handlers (10)

| Trigger | Event | Source | Handler |
|---|---|---|---|
| `Cron` | `CronExpression.EVERY_DAY_AT_4AM` | [myanflix-backend/src/ads/ad-playback-cleanup.service.ts:35](../src/ads/ad-playback-cleanup.service.ts#L35) | `AdPlaybackCleanupService.sweepDeadPlaybacks` |
| `Cron` | `CronExpression.EVERY_DAY_AT_2AM` | [myanflix-backend/src/auth/refresh-token-sweeper.service.ts:38](../src/auth/refresh-token-sweeper.service.ts#L38) | `RefreshTokenSweeperService.sweepExpired` |
| `Cron` | `CronExpression.EVERY_HOUR` | [myanflix-backend/src/lottery/claims/lottery-claim-expiry.service.ts:22](../src/lottery/claims/lottery-claim-expiry.service.ts#L22) | `LotteryClaimExpiryService.tick` |
| `Cron` | `CronExpression.EVERY_MINUTE` | [myanflix-backend/src/lottery/lottery-draw-closer.service.ts:31](../src/lottery/lottery-draw-closer.service.ts#L31) | `LotteryDrawCloserService.tick` |
| `Cron` | `CronExpression.EVERY_5_MINUTES` | [myanflix-backend/src/lottery/results/lottery-results-fetcher.service.ts:63](../src/lottery/results/lottery-results-fetcher.service.ts#L63) | `LotteryResultsFetcherService.tick` |
| `Cron` | `CronExpression.EVERY_MINUTE` | [myanflix-backend/src/lucky-draw/lucky.service.ts:311](../src/lucky-draw/lucky.service.ts#L311) | `LuckyService.closeDue` |
| `Cron` | `CronExpression.EVERY_DAY_AT_5AM` | [myanflix-backend/src/otp/otp.service.ts:262](../src/otp/otp.service.ts#L262) | `OtpService.sweepOldCodes` |
| `Interval` | `sms-gateway-sweeper` | [myanflix-backend/src/sms-gateway/sms-sweeper.service.ts:63](../src/sms-gateway/sms-sweeper.service.ts#L63) | `SmsSweeperService.sweep` |
| `Cron` | `CronExpression.EVERY_DAY_AT_3AM` | [myanflix-backend/src/uploads/upload-cleanup.service.ts:93](../src/uploads/upload-cleanup.service.ts#L93) | `UploadCleanupService.sweepAbandonedMultipartUploads` |
| `Cron` | `CronExpression.EVERY_DAY_AT_4AM` | [myanflix-backend/src/uploads/upload-cleanup.service.ts:237](../src/uploads/upload-cleanup.service.ts#L237) | `UploadCleanupService.sweepStaleLocalScratch` |

## Model operations and SQL (517)

| Source | Enclosing handler | Operation or SQL preview |
|---|---|---|
| [myanflix-backend/src/ads/ad-analytics.service.ts:188](../src/ads/ad-analytics.service.ts#L188) | `AdAnalyticsService.ads` | `SQL /* ad-analytics:per-ad */ SELECT a."id", a."title", a."format", a."isActive", a."startsAt", a."endsAt", a."videoKey", a."imageKey"…` |
| [myanflix-backend/src/ads/ad-analytics.service.ts:257](../src/ads/ad-analytics.service.ts#L257) | `AdAnalyticsService.byDate` | `SQL /* ad-analytics:by-date */ SELECT to_char(${mmt(Prisma.sql'p."startedAt"')}, 'YYYY-MM-DD') AS "key", COUNT(*)::int AS "impressions…` |
| [myanflix-backend/src/ads/ad-analytics.service.ts:298](../src/ads/ad-analytics.service.ts#L298) | `AdAnalyticsService.figures` | `SQL /* ad-analytics:counts */ SELECT COUNT(*)::int AS "impressions", (COUNT(*) FILTER (WHERE p."placement" <> ${CORNER}))::int AS "vid…` |
| [myanflix-backend/src/ads/ad-analytics.service.ts:315](../src/ads/ad-analytics.service.ts#L315) | `AdAnalyticsService.figures` | `SQL /* ad-analytics:load-failures */ SELECT COUNT(*)::int AS "loadFailures" FROM "advertisement_playbacks" p WHERE p."startedAt" IS NU…` |
| [myanflix-backend/src/ads/ad-decision.service.ts:829](../src/ads/ad-decision.service.ts#L829) | `AdDecisionService.isSubscribed` | `userSubscription.findFirst` |
| [myanflix-backend/src/ads/ad-decision.service.ts:872](../src/ads/ad-decision.service.ts#L872) | `AdDecisionService.lock` | `SQL SELECT pg_advisory_xact_lock(hashtext(${'ad_preroll.${userId}.${movieId}'}))'` |
| [myanflix-backend/src/ads/ad-decision.service.ts:922](../src/ads/ad-decision.service.ts#L922) | `AdDecisionService.history` | `SQL /* ads-decision:history */ SELECT "advertisementId", MAX(COALESCE("startedAt", "createdAt")) AS "lastStartedAt", (COUNT(*) FILTER …` |
| [myanflix-backend/src/ads/ad-settings.service.ts:93](../src/ads/ad-settings.service.ts#L93) | `AdSettingsService.update` | `SQL SELECT pg_advisory_xact_lock(hashtext(${AD_SETTINGS_LOCK_NAMESPACE}))'` |
| [myanflix-backend/src/analytics/analytics.service.ts:67](../src/analytics/analytics.service.ts#L67) | `AnalyticsService.getOverview` | `transaction.aggregate` |
| [myanflix-backend/src/analytics/analytics.service.ts:111](../src/analytics/analytics.service.ts#L111) | `AnalyticsService.getUserGrowthTrend` | `SQL  SELECT extract(year FROM "localCreatedAt")::int AS "year", extract(month FROM "localCreatedAt")::int - 1 AS "month", count(*)::in…` |
| [myanflix-backend/src/audit/audit.service.ts:153](../src/audit/audit.service.ts#L153) | `AuditService.anonymiseUser` | `SQL  UPDATE "audit_logs" SET "before" = CASE WHEN jsonb_typeof("before") = 'object' THEN "before" &#124;&#124; ${identity}::jsonb ELSE…` |
| [myanflix-backend/src/audit/audit.service.ts:162](../src/audit/audit.service.ts#L162) | `AuditService.anonymiseUser` | `SQL  UPDATE "audit_logs" SET "targetLabel" = regexp_replace("targetLabel", ${namePattern}, ${'@${username}'}, 'g') WHERE strpos("targe…` |
| [myanflix-backend/src/auth/auth.service.ts:401](../src/auth/auth.service.ts#L401) | `AuthService.refresh` | `SQL  SELECT "id", "username", "role", "appRoleId", "status", "sessionsRevokedAt" FROM "users" WHERE "id" = ${payload.sub} FOR SHARE'` |
| [myanflix-backend/src/auth/refresh-token-sweeper.service.ts:44](../src/auth/refresh-token-sweeper.service.ts#L44) | `RefreshTokenSweeperService.sweepExpired` | `SQL  DELETE FROM "refresh_tokens" WHERE "id" IN ( SELECT "id" FROM "refresh_tokens" WHERE "expiresAt" < ${cutoff} LIMIT ${REFRESH_TOKE…` |
| [myanflix-backend/src/auth/session-revocation.service.ts:103](../src/auth/session-revocation.service.ts#L103) | `SessionRevocationService.revokeAll` | `SQL SELECT "sessionsRevokedAt", "role", "status" FROM "users" WHERE "id" = ${userId} FOR UPDATE'` |
| [myanflix-backend/src/bank-events/bank-events-device-binding.service.ts:134](../src/bank-events/bank-events-device-binding.service.ts#L134) | `BankEventsDeviceBindingService.pinnedDeviceSerial` | `bankEventsBinding.findUnique` |
| [myanflix-backend/src/bank-events/bank-events-device-binding.service.ts:150](../src/bank-events/bank-events-device-binding.service.ts#L150) | `BankEventsDeviceBindingService.pinIfEmpty` | `SQL  INSERT INTO "bank_events_binding" ("id", "deviceSerial", "pinnedAt", "rejectedCount", "createdAt", "updatedAt") VALUES (${BINDING…` |
| [myanflix-backend/src/bank-events/bank-events-device-binding.service.ts:185](../src/bank-events/bank-events-device-binding.service.ts#L185) | `BankEventsDeviceBindingService.reject` | `bankEventsBinding.findUnique` |
| [myanflix-backend/src/bank-events/bank-events-device-binding.service.ts:195](../src/bank-events/bank-events-device-binding.service.ts#L195) | `BankEventsDeviceBindingService.reject` | `bankEventsBinding.updateMany` |
| [myanflix-backend/src/bank-events/bank-events-device-binding.service.ts:230](../src/bank-events/bank-events-device-binding.service.ts#L230) | `BankEventsDeviceBindingService.view` | `bankEventsBinding.findUnique` |
| [myanflix-backend/src/bank-events/bank-events-device-binding.service.ts:263](../src/bank-events/bank-events-device-binding.service.ts#L263) | `BankEventsDeviceBindingService.reset` | `bankEventsBinding.upsert` |
| [myanflix-backend/src/bank-events/bank-events.service.ts:160](../src/bank-events/bank-events.service.ts#L160) | `BankEventsService.readStatuses` | `bankTransaction.findMany` |
| [myanflix-backend/src/bank-events/bank-events.service.ts:247](../src/bank-events/bank-events.service.ts#L247) | `BankEventsService.processOne` | `bankTransaction.findFirst` |
| [myanflix-backend/src/bank-events/bank-events.service.ts:290](../src/bank-events/bank-events.service.ts#L290) | `BankEventsService.storeAndMatch` | `SQL SELECT pg_advisory_xact_lock(hashtext('bank-event'), hashtext(${input.idempotencyKey}))'` |
| [myanflix-backend/src/bank-events/bank-events.service.ts:345](../src/bank-events/bank-events.service.ts#L345) | `BankEventsService.alreadyStoredResult` | `deposit.findUnique` |
| [myanflix-backend/src/bank-events/bank-events.service.ts:352](../src/bank-events/bank-events.service.ts#L352) | `BankEventsService.alreadyStoredResult` | `withdrawal.findUnique` |
| [myanflix-backend/src/bank-events/bank-events.service.ts:370](../src/bank-events/bank-events.service.ts#L370) | `BankEventsService.lookupAccount` | `paymentAccount.findUnique` |
| [myanflix-backend/src/bank-events/bank-events.service.ts:398](../src/bank-events/bank-events.service.ts#L398) | `BankEventsService.listActiveAccounts` | `paymentAccount.findMany` |
| [myanflix-backend/src/bank-events/bank-events.service.ts:445](../src/bank-events/bank-events.service.ts#L445) | `BankEventsService.attachTransactionScreenshot` | `bankTransaction.findUnique` |
| [myanflix-backend/src/bank-events/bank-events.service.ts:474](../src/bank-events/bank-events.service.ts#L474) | `BankEventsService.attachTransactionScreenshot` | `bankTransaction.updateMany` |
| [myanflix-backend/src/bank-events/bank-events.service.ts:491](../src/bank-events/bank-events.service.ts#L491) | `BankEventsService.attachTransactionScreenshot` | `deposit.updateMany` |
| [myanflix-backend/src/bank-events/bank-events.service.ts:521](../src/bank-events/bank-events.service.ts#L521) | `BankEventsService.attachTransactionScreenshot` | `withdrawal.updateMany` |
| [myanflix-backend/src/bank-events/bank-events.service.ts:565](../src/bank-events/bank-events.service.ts#L565) | `BankEventsService.attachScreenshot` | `bankTransaction.findUnique` |
| [myanflix-backend/src/bank-events/bank-events.service.ts:575](../src/bank-events/bank-events.service.ts#L575) | `BankEventsService.attachScreenshot` | `deposit.findUnique` |
| [myanflix-backend/src/bank-events/bank-events.service.ts:583](../src/bank-events/bank-events.service.ts#L583) | `BankEventsService.attachScreenshot` | `withdrawal.findUnique` |
| [myanflix-backend/src/bank-events/bank-events.service.ts:618](../src/bank-events/bank-events.service.ts#L618) | `BankEventsService.attachScreenshot` | `deposit.updateMany` |
| [myanflix-backend/src/bank-events/bank-events.service.ts:632](../src/bank-events/bank-events.service.ts#L632) | `BankEventsService.attachScreenshot` | `withdrawal.updateMany` |
| [myanflix-backend/src/bank-events/bank-events.service.ts:652](../src/bank-events/bank-events.service.ts#L652) | `BankEventsService.pushDepositUpdates` | `deposit.findMany` |
| [myanflix-backend/src/bank-events/deposit-matcher.ts:126](../src/bank-events/deposit-matcher.ts#L126) | `findOpenDepositByReference` | `SQL SELECT ${OPEN_DEPOSIT_COLUMNS} FROM deposits WHERE "declaredPaymentAccountId" = ${paymentAccountId} AND reference = ${reference} A…` |
| [myanflix-backend/src/bank-events/deposit-matcher.ts:227](../src/bank-events/deposit-matcher.ts#L227) | `claimDepositWithTransaction` | `deposit.findUniqueOrThrow` |
| [myanflix-backend/src/bank-events/deposit-matcher.ts:229](../src/bank-events/deposit-matcher.ts#L229) | `claimDepositWithTransaction` | `deposit.updateMany` |
| [myanflix-backend/src/bank-events/deposit-matcher.ts:250](../src/bank-events/deposit-matcher.ts#L250) | `claimDepositWithTransaction` | `deposit.findUniqueOrThrow` |
| [myanflix-backend/src/bank-events/deposit-matcher.ts:366](../src/bank-events/deposit-matcher.ts#L366) | `applyReceivedEvent` | `deposit.findUnique` |
| [myanflix-backend/src/bank-events/deposit-reference-lock.ts:10](../src/bank-events/deposit-reference-lock.ts#L10) | `lockDepositReference` | `SQL SELECT pg_advisory_xact_lock(hashtext('deposit-reference'), hashtext(${reference.toUpperCase()}))'` |
| [myanflix-backend/src/bank-events/deposit-risk.ts:77](../src/bank-events/deposit-risk.ts#L77) | `findDepositTwins` | `deposit.findMany` |
| [myanflix-backend/src/bank-events/deposit-risk.ts:96](../src/bank-events/deposit-risk.ts#L96) | `countRecentDepositsByUser` | `deposit.findMany` |
| [myanflix-backend/src/bank-events/deposit-risk.ts:142](../src/bank-events/deposit-risk.ts#L142) | `updateDepositRisk` | `deposit.update` |
| [myanflix-backend/src/bank-events/deposit-risk.ts:219](../src/bank-events/deposit-risk.ts#L219) | `clearDepositScreenshotReason` | `deposit.findUnique` |
| [myanflix-backend/src/bank-events/payout-preparation-state.ts:43](../src/bank-events/payout-preparation-state.ts#L43) | `lockPayoutWithdrawal` | `SQL SELECT "id" FROM "withdrawals" WHERE "id" = ${id} FOR NO KEY UPDATE'` |
| [myanflix-backend/src/bank-events/payout-preparation.service.ts:60](../src/bank-events/payout-preparation.service.ts#L60) | `PayoutPreparationService.status` | `withdrawalPayoutPreparation.findUnique` |
| [myanflix-backend/src/bank-events/payout-preparation.service.ts:90](../src/bank-events/payout-preparation.service.ts#L90) | `PayoutPreparationService.queue` | `withdrawal.findUnique` |
| [myanflix-backend/src/bank-events/payout-preparation.service.ts:93](../src/bank-events/payout-preparation.service.ts#L93) | `PayoutPreparationService.queue` | `paymentAccount.findUnique` |
| [myanflix-backend/src/bank-events/payout-preparation.service.ts:127](../src/bank-events/payout-preparation.service.ts#L127) | `PayoutPreparationService.queue` | `withdrawalPayoutPreparation.createMany` |
| [myanflix-backend/src/bank-events/payout-preparation.service.ts:132](../src/bank-events/payout-preparation.service.ts#L132) | `PayoutPreparationService.queue` | `withdrawalPayoutPreparation.updateMany` |
| [myanflix-backend/src/bank-events/payout-preparation.service.ts:154](../src/bank-events/payout-preparation.service.ts#L154) | `PayoutPreparationService.claim` | `SQL SELECT "id" FROM "payment_accounts" WHERE "id" = ${paymentAccountId} FOR NO KEY UPDATE'` |
| [myanflix-backend/src/bank-events/payout-preparation.service.ts:156](../src/bank-events/payout-preparation.service.ts#L156) | `PayoutPreparationService.claim` | `withdrawalPayoutPreparation.findFirst` |
| [myanflix-backend/src/bank-events/payout-preparation.service.ts:177](../src/bank-events/payout-preparation.service.ts#L177) | `PayoutPreparationService.claim` | `withdrawalPayoutPreparation.findFirst` |
| [myanflix-backend/src/bank-events/payout-preparation.service.ts:188](../src/bank-events/payout-preparation.service.ts#L188) | `PayoutPreparationService.claim` | `withdrawalPayoutPreparation.updateMany` |
| [myanflix-backend/src/bank-events/payout-preparation.service.ts:212](../src/bank-events/payout-preparation.service.ts#L212) | `PayoutPreparationService.dispatch` | `SQL SELECT "id" FROM "payment_accounts" WHERE "id" = ${paymentAccountId} FOR NO KEY UPDATE'` |
| [myanflix-backend/src/bank-events/payout-preparation.service.ts:214](../src/bank-events/payout-preparation.service.ts#L214) | `PayoutPreparationService.dispatch` | `withdrawalPayoutPreparation.findUnique` |
| [myanflix-backend/src/bank-events/payout-preparation.service.ts:221](../src/bank-events/payout-preparation.service.ts#L221) | `PayoutPreparationService.dispatch` | `withdrawalPayoutPreparation.updateMany` |
| [myanflix-backend/src/bank-events/payout-preparation.service.ts:245](../src/bank-events/payout-preparation.service.ts#L245) | `PayoutPreparationService.report` | `withdrawalPayoutPreparation.updateMany` |
| [myanflix-backend/src/bank-events/payout-preparation.service.ts:251](../src/bank-events/payout-preparation.service.ts#L251) | `PayoutPreparationService.report` | `withdrawalPayoutPreparation.findUnique` |
| [myanflix-backend/src/bank-events/payout-preparation.service.ts:257](../src/bank-events/payout-preparation.service.ts#L257) | `PayoutPreparationService.report` | `withdrawalPayoutPreparation.updateMany` |
| [myanflix-backend/src/bank-events/payout-preparation.service.ts:274](../src/bank-events/payout-preparation.service.ts#L274) | `PayoutPreparationService.waitingForReceipt` | `withdrawalPayoutPreparation.findMany` |
| [myanflix-backend/src/bank-events/payout-preparation.service.ts:376](../src/bank-events/payout-preparation.service.ts#L376) | `PayoutPreparationService.checkReceiptOwner` | `withdrawalPayoutPreparation.findMany` |
| [myanflix-backend/src/bank-events/payout-preparation.service.ts:416](../src/bank-events/payout-preparation.service.ts#L416) | `PayoutPreparationService.findCompatibleBankRecord` | `bankTransaction.findMany` |
| [myanflix-backend/src/bank-events/payout-preparation.service.ts:463](../src/bank-events/payout-preparation.service.ts#L463) | `PayoutPreparationService.matchBankReceipt` | `withdrawalPayoutPreparation.findUnique` |
| [myanflix-backend/src/bank-events/payout-preparation.service.ts:471](../src/bank-events/payout-preparation.service.ts#L471) | `PayoutPreparationService.matchBankReceipt` | `SQL SELECT "id" FROM "payment_accounts" WHERE "id" = ${target.paymentAccountId} FOR NO KEY UPDATE'` |
| [myanflix-backend/src/bank-events/payout-preparation.service.ts:473](../src/bank-events/payout-preparation.service.ts#L473) | `PayoutPreparationService.matchBankReceipt` | `withdrawalPayoutPreparation.findUnique` |
| [myanflix-backend/src/bank-events/payout-preparation.service.ts:496](../src/bank-events/payout-preparation.service.ts#L496) | `PayoutPreparationService.matchBankReceipt` | `withdrawalPayoutPreparation.findFirst` |
| [myanflix-backend/src/bank-events/payout-preparation.service.ts:528](../src/bank-events/payout-preparation.service.ts#L528) | `PayoutPreparationService.matchBankReceipt` | `SQL UPDATE "withdrawal_payout_preparations" SET "recoveryTxCode" = NULL WHERE "paymentAccountId" = ${target.paymentAccountId} AND "rec…` |
| [myanflix-backend/src/bank-events/payout-preparation.service.ts:530](../src/bank-events/payout-preparation.service.ts#L530) | `PayoutPreparationService.matchBankReceipt` | `withdrawalPayoutPreparation.update` |
| [myanflix-backend/src/bank-events/payout-preparation.service.ts:536](../src/bank-events/payout-preparation.service.ts#L536) | `PayoutPreparationService.matchBankReceipt` | `withdrawalPayoutPreparation.update` |
| [myanflix-backend/src/bank-events/payout-preparation.service.ts:581](../src/bank-events/payout-preparation.service.ts#L581) | `PayoutPreparationService.confirmBankFailure` | `withdrawalPayoutPreparation.findUnique` |
| [myanflix-backend/src/bank-events/payout-preparation.service.ts:628](../src/bank-events/payout-preparation.service.ts#L628) | `PayoutPreparationService.confirmBankFailure` | `bankTransaction.findMany` |
| [myanflix-backend/src/bank-events/payout-preparation.service.ts:659](../src/bank-events/payout-preparation.service.ts#L659) | `PayoutPreparationService.confirmBankFailure` | `withdrawalPayoutPreparation.updateMany` |
| [myanflix-backend/src/bank-events/payout-preparation.service.ts:692](../src/bank-events/payout-preparation.service.ts#L692) | `PayoutPreparationService.flagReceiptForReview` | `withdrawalPayoutPreparation.findUnique` |
| [myanflix-backend/src/bank-events/payout-preparation.service.ts:699](../src/bank-events/payout-preparation.service.ts#L699) | `PayoutPreparationService.flagReceiptForReview` | `withdrawalPayoutPreparation.updateMany` |
| [myanflix-backend/src/bank-events/payout-preparation.service.ts:766](../src/bank-events/payout-preparation.service.ts#L766) | `PayoutPreparationService.linkPayoutReceipt` | `bankTransaction.updateMany` |
| [myanflix-backend/src/bank-events/payout-preparation.service.ts:822](../src/bank-events/payout-preparation.service.ts#L822) | `PayoutPreparationService.saveReceipt` | `withdrawalPayoutPreparation.findUnique` |
| [myanflix-backend/src/bank-events/payout-preparation.service.ts:857](../src/bank-events/payout-preparation.service.ts#L857) | `PayoutPreparationService.saveReceipt` | `SQL SELECT "id" FROM "payment_accounts" WHERE "id" = ${preparation.paymentAccountId} FOR NO KEY UPDATE'` |
| [myanflix-backend/src/bank-events/payout-preparation.service.ts:859](../src/bank-events/payout-preparation.service.ts#L859) | `PayoutPreparationService.saveReceipt` | `withdrawalPayoutPreparation.findUniqueOrThrow` |
| [myanflix-backend/src/bank-events/payout-preparation.service.ts:947](../src/bank-events/payout-preparation.service.ts#L947) | `PayoutPreparationService.saveReceipt` | `withdrawalPayoutPreparation.updateMany` |
| [myanflix-backend/src/bank-events/payout-preparation.service.ts:1008](../src/bank-events/payout-preparation.service.ts#L1008) | `PayoutPreparationService.receipt` | `withdrawalPayoutPreparation.findUnique` |
| [myanflix-backend/src/bank-events/withdrawal-matcher.ts:154](../src/bank-events/withdrawal-matcher.ts#L154) | `findOpenWithdrawalsByAmount` | `SQL SELECT id, "userId", amount, "approvedAt", "transferPaymentAccountId", "matchStatus", "riskLevel", "riskReasons" FROM withdrawals …` |
| [myanflix-backend/src/bank-events/withdrawal-matcher.ts:206](../src/bank-events/withdrawal-matcher.ts#L206) | `findCodedWithdrawalsForEvent` | `withdrawal.findMany` |
| [myanflix-backend/src/bank-events/withdrawal-matcher.ts:256](../src/bank-events/withdrawal-matcher.ts#L256) | `claimWithdrawal` | `withdrawal.findUniqueOrThrow` |
| [myanflix-backend/src/bank-events/withdrawal-matcher.ts:260](../src/bank-events/withdrawal-matcher.ts#L260) | `claimWithdrawal` | `withdrawal.updateMany` |
| [myanflix-backend/src/bank-events/withdrawal-matcher.ts:286](../src/bank-events/withdrawal-matcher.ts#L286) | `claimWithdrawal` | `withdrawal.findUniqueOrThrow` |
| [myanflix-backend/src/bank-events/withdrawal-matcher.ts:436](../src/bank-events/withdrawal-matcher.ts#L436) | `applySentEvent` | `withdrawal.findUnique` |
| [myanflix-backend/src/bank-events/withdrawal-matcher.ts:560](../src/bank-events/withdrawal-matcher.ts#L560) | `rematchParkedSentTransaction` | `bankTransaction.findUnique` |
| [myanflix-backend/src/bank-events/withdrawal-matcher.ts:622](../src/bank-events/withdrawal-matcher.ts#L622) | `matchTypedCode` | `withdrawal.findUnique` |
| [myanflix-backend/src/bank-events/withdrawal-risk.ts:67](../src/bank-events/withdrawal-risk.ts#L67) | `findWithdrawalCodeTwins` | `withdrawal.findMany` |
| [myanflix-backend/src/bank-events/withdrawal-risk.ts:82](../src/bank-events/withdrawal-risk.ts#L82) | `updateWithdrawalRisk` | `withdrawal.update` |
| [myanflix-backend/src/bank-events/withdrawal-risk.ts:190](../src/bank-events/withdrawal-risk.ts#L190) | `pushWithdrawalVerificationUpdates` | `withdrawal.findMany` |
| [myanflix-backend/src/bank-transactions/bank-transaction-store.ts:129](../src/bank-transactions/bank-transaction-store.ts#L129) | `storeTransaction` | `bankTransaction.findUnique` |
| [myanflix-backend/src/bank-transactions/bank-transaction-store.ts:145](../src/bank-transactions/bank-transaction-store.ts#L145) | `storeTransaction` | `bankTransaction.updateMany` |
| [myanflix-backend/src/bank-transactions/bank-transaction-store.ts:160](../src/bank-transactions/bank-transaction-store.ts#L160) | `storeTransaction` | `bankTransaction.create` |
| [myanflix-backend/src/bank-transactions/bank-transaction-store.ts:234](../src/bank-transactions/bank-transaction-store.ts#L234) | `findOpenReceivedTransactions` | `SQL SELECT id, "idempotencyKey", "deviceSerial", "paymentAccountId", amount, "txCode", "txCodeLast6", "occurredAt", "screenshotKey", c…` |
| [myanflix-backend/src/bank-transactions/bank-transaction-store.ts:297](../src/bank-transactions/bank-transaction-store.ts#L297) | `linkToDeposit` | `bankTransaction.updateMany` |
| [myanflix-backend/src/bank-transactions/bank-transaction-store.ts:340](../src/bank-transactions/bank-transaction-store.ts#L340) | `linkToWithdrawal` | `bankTransaction.updateMany` |
| [myanflix-backend/src/bank-transactions/bank-transaction-store.ts:381](../src/bank-transactions/bank-transaction-store.ts#L381) | `markAmbiguous` | `bankTransaction.updateMany` |
| [myanflix-backend/src/bank-transactions/bank-transaction-store.ts:417](../src/bank-transactions/bank-transaction-store.ts#L417) | `markUnmatched` | `bankTransaction.updateMany` |
| [myanflix-backend/src/bank-transactions/bank-transaction-store.ts:473](../src/bank-transactions/bank-transaction-store.ts#L473) | `findParkedSentByCode` | `bankTransaction.findMany` |
| [myanflix-backend/src/bank-transactions/bank-transaction-store.ts:499](../src/bank-transactions/bank-transaction-store.ts#L499) | `findParkedSentForApproval` | `bankTransaction.findMany` |
| [myanflix-backend/src/bank-transactions/bank-transaction-store.ts:531](../src/bank-transactions/bank-transaction-store.ts#L531) | `unlinkByDeposit` | `bankTransaction.findUnique` |
| [myanflix-backend/src/bank-transactions/bank-transaction-store.ts:536](../src/bank-transactions/bank-transaction-store.ts#L536) | `unlinkByDeposit` | `bankTransaction.update` |
| [myanflix-backend/src/bank-transactions/bank-transaction-store.ts:563](../src/bank-transactions/bank-transaction-store.ts#L563) | `unlinkByWithdrawal` | `bankTransaction.findUnique` |
| [myanflix-backend/src/bank-transactions/bank-transaction-store.ts:568](../src/bank-transactions/bank-transaction-store.ts#L568) | `unlinkByWithdrawal` | `bankTransaction.update` |
| [myanflix-backend/src/bank-transactions/bank-transaction-store.ts:670](../src/bank-transactions/bank-transaction-store.ts#L670) | `pushBankTransactionChange` | `bankTransaction.findUnique` |
| [myanflix-backend/src/bank-transactions/bank-transactions.service.ts:68](../src/bank-transactions/bank-transactions.service.ts#L68) | `BankTransactionsService.findAll` | `SQL SELECT id FROM bank_transactions WHERE ${predicate} ORDER BY "occurredAt" DESC, id DESC LIMIT ${limit} OFFSET ${(page - 1) * limit…` |
| [myanflix-backend/src/bank-transactions/bank-transactions.service.ts:80](../src/bank-transactions/bank-transactions.service.ts#L80) | `BankTransactionsService.findAll` | `SQL SELECT count(*)::int AS n FROM ( SELECT 1 FROM bank_transactions WHERE ${predicate} ORDER BY "occurredAt" DESC LIMIT ${LIST_COUNT_…` |
| [myanflix-backend/src/bank-transactions/bank-transactions.service.ts:93](../src/bank-transactions/bank-transactions.service.ts#L93) | `BankTransactionsService.findAll` | `bankTransaction.findMany` |
| [myanflix-backend/src/bank-transactions/bank-transactions.service.ts:160](../src/bank-transactions/bank-transactions.service.ts#L160) | `BankTransactionsService.findOne` | `bankTransaction.findUnique` |
| [myanflix-backend/src/bank-transactions/bank-transactions.service.ts:179](../src/bank-transactions/bank-transactions.service.ts#L179) | `BankTransactionsService.listDevices` | `SQL WITH RECURSIVE d AS ( (SELECT "deviceSerial" FROM bank_transactions ORDER BY "deviceSerial" LIMIT 1) UNION ALL SELECT (SELECT "dev…` |
| [myanflix-backend/src/bank-transactions/bank-transactions.service.ts:199](../src/bank-transactions/bank-transactions.service.ts#L199) | `BankTransactionsService.listDevices` | `SQL SELECT (SELECT "occurredAt" FROM bank_transactions WHERE "deviceSerial" = ${deviceSerial} ORDER BY "occurredAt" DESC LIMIT 1) AS "…` |
| [myanflix-backend/src/bank-transactions/bank-transactions.service.ts:232](../src/bank-transactions/bank-transactions.service.ts#L232) | `BankTransactionsService.getScreenshot` | `bankTransaction.findUnique` |
| [myanflix-backend/src/comments/comments.service.ts:278](../src/comments/comments.service.ts#L278) | `CommentsService.create` | `SQL SELECT pg_advisory_xact_lock(hashtext('comments.post'), hashtext(${userId}))'` |
| [myanflix-backend/src/comments/comments.service.ts:476](../src/comments/comments.service.ts#L476) | `CommentsService.busyPreviewIds` | `SQL  SELECT ranked.id FROM ( SELECT c.id, row_number() OVER ( PARTITION BY c."parentId" ORDER BY c."createdAt" ASC, c.id ASC ) AS rn F…` |
| [myanflix-backend/src/deposits/deposits.service.ts:257](../src/deposits/deposits.service.ts#L257) | `DepositsService.create` | `deposit.findFirst` |
| [myanflix-backend/src/deposits/deposits.service.ts:274](../src/deposits/deposits.service.ts#L274) | `DepositsService.create` | `paymentAccount.findUnique` |
| [myanflix-backend/src/deposits/deposits.service.ts:304](../src/deposits/deposits.service.ts#L304) | `DepositsService.create` | `deposit.create` |
| [myanflix-backend/src/deposits/deposits.service.ts:445](../src/deposits/deposits.service.ts#L445) | `DepositsService.pushBankTransactionUpdate` | `bankTransaction.findUnique` |
| [myanflix-backend/src/deposits/deposits.service.ts:500](../src/deposits/deposits.service.ts#L500) | `DepositsService.pushVerificationUpdates` | `deposit.findMany` |
| [myanflix-backend/src/deposits/deposits.service.ts:566](../src/deposits/deposits.service.ts#L566) | `DepositsService.findAllAdmin` | `deposit.findMany` |
| [myanflix-backend/src/deposits/deposits.service.ts:576](../src/deposits/deposits.service.ts#L576) | `DepositsService.findAllAdmin` | `deposit.count` |
| [myanflix-backend/src/deposits/deposits.service.ts:616](../src/deposits/deposits.service.ts#L616) | `DepositsService.getAdminStats` | `deposit.groupBy` |
| [myanflix-backend/src/deposits/deposits.service.ts:629](../src/deposits/deposits.service.ts#L629) | `DepositsService.getAdminStats` | `deposit.count` |
| [myanflix-backend/src/deposits/deposits.service.ts:681](../src/deposits/deposits.service.ts#L681) | `DepositsService.findOpenAdmin` | `SQL SELECT id FROM deposits WHERE ${predicate} ORDER BY "createdAt" DESC LIMIT ${limit} OFFSET ${(page - 1) * limit}', )` |
| [myanflix-backend/src/deposits/deposits.service.ts:686](../src/deposits/deposits.service.ts#L686) | `DepositsService.findOpenAdmin` | `SQL SELECT count(*)::int AS n FROM deposits WHERE ${predicate}', )` |
| [myanflix-backend/src/deposits/deposits.service.ts:694](../src/deposits/deposits.service.ts#L694) | `DepositsService.findOpenAdmin` | `deposit.findMany` |
| [myanflix-backend/src/deposits/deposits.service.ts:716](../src/deposits/deposits.service.ts#L716) | `DepositsService.findOneAdmin` | `deposit.findUnique` |
| [myanflix-backend/src/deposits/deposits.service.ts:743](../src/deposits/deposits.service.ts#L743) | `DepositsService.findAll` | `deposit.findMany` |
| [myanflix-backend/src/deposits/deposits.service.ts:749](../src/deposits/deposits.service.ts#L749) | `DepositsService.findAll` | `deposit.count` |
| [myanflix-backend/src/deposits/deposits.service.ts:768](../src/deposits/deposits.service.ts#L768) | `DepositsService.guardDepositCredit` | `SQL SELECT pg_advisory_xact_lock(hashtext('deposit-credit'), hashtext(${reference}))'` |
| [myanflix-backend/src/deposits/deposits.service.ts:770](../src/deposits/deposits.service.ts#L770) | `DepositsService.guardDepositCredit` | `deposit.findMany` |
| [myanflix-backend/src/deposits/deposits.service.ts:790](../src/deposits/deposits.service.ts#L790) | `DepositsService.guardDepositCredit` | `bankTransaction.findMany` |
| [myanflix-backend/src/deposits/deposits.service.ts:823](../src/deposits/deposits.service.ts#L823) | `DepositsService.approve` | `deposit.findUnique` |
| [myanflix-backend/src/deposits/deposits.service.ts:871](../src/deposits/deposits.service.ts#L871) | `DepositsService.approve` | `deposit.updateMany` |
| [myanflix-backend/src/deposits/deposits.service.ts:887](../src/deposits/deposits.service.ts#L887) | `DepositsService.approve` | `deposit.findUnique` |
| [myanflix-backend/src/deposits/deposits.service.ts:925](../src/deposits/deposits.service.ts#L925) | `DepositsService.approve` | `deposit.update` |
| [myanflix-backend/src/deposits/deposits.service.ts:933](../src/deposits/deposits.service.ts#L933) | `DepositsService.approve` | `transaction.create` |
| [myanflix-backend/src/deposits/deposits.service.ts:952](../src/deposits/deposits.service.ts#L952) | `DepositsService.approve` | `deposit.findUniqueOrThrow` |
| [myanflix-backend/src/deposits/deposits.service.ts:959](../src/deposits/deposits.service.ts#L959) | `DepositsService.approve` | `wallet.findUniqueOrThrow` |
| [myanflix-backend/src/deposits/deposits.service.ts:1128](../src/deposits/deposits.service.ts#L1128) | `DepositsService.createManual` | `deposit.findFirst` |
| [myanflix-backend/src/deposits/deposits.service.ts:1142](../src/deposits/deposits.service.ts#L1142) | `DepositsService.createManual` | `paymentAccount.findUnique` |
| [myanflix-backend/src/deposits/deposits.service.ts:1157](../src/deposits/deposits.service.ts#L1157) | `DepositsService.createManual` | `deposit.create` |
| [myanflix-backend/src/deposits/deposits.service.ts:1191](../src/deposits/deposits.service.ts#L1191) | `DepositsService.createManual` | `deposit.update` |
| [myanflix-backend/src/deposits/deposits.service.ts:1199](../src/deposits/deposits.service.ts#L1199) | `DepositsService.createManual` | `transaction.create` |
| [myanflix-backend/src/deposits/deposits.service.ts:1229](../src/deposits/deposits.service.ts#L1229) | `DepositsService.createManual` | `deposit.findUniqueOrThrow` |
| [myanflix-backend/src/deposits/deposits.service.ts:1236](../src/deposits/deposits.service.ts#L1236) | `DepositsService.createManual` | `wallet.findUniqueOrThrow` |
| [myanflix-backend/src/deposits/deposits.service.ts:1325](../src/deposits/deposits.service.ts#L1325) | `DepositsService.reject` | `deposit.findUnique` |
| [myanflix-backend/src/deposits/deposits.service.ts:1351](../src/deposits/deposits.service.ts#L1351) | `DepositsService.reject` | `deposit.updateMany` |
| [myanflix-backend/src/deposits/deposits.service.ts:1380](../src/deposits/deposits.service.ts#L1380) | `DepositsService.reject` | `deposit.findUniqueOrThrow` |
| [myanflix-backend/src/deposits/deposits.service.ts:1467](../src/deposits/deposits.service.ts#L1467) | `DepositsService.updateReceivingAccount` | `deposit.findUnique` |
| [myanflix-backend/src/deposits/deposits.service.ts:1499](../src/deposits/deposits.service.ts#L1499) | `DepositsService.updateReceivingAccount` | `deposit.update` |
| [myanflix-backend/src/deposits/deposits.service.ts:1616](../src/deposits/deposits.service.ts#L1616) | `DepositsService.reviewVerification` | `deposit.findUnique` |
| [myanflix-backend/src/deposits/deposits.service.ts:1665](../src/deposits/deposits.service.ts#L1665) | `DepositsService.reviewVerification` | `deposit.update` |
| [myanflix-backend/src/deposits/deposits.service.ts:1743](../src/deposits/deposits.service.ts#L1743) | `DepositsService.getBankScreenshot` | `deposit.findUnique` |
| [myanflix-backend/src/feedback/feedback.service.ts:61](../src/feedback/feedback.service.ts#L61) | `FeedbackService.create` | `SQL SELECT pg_advisory_xact_lock(hashtext('feedback.create'), hashtext(${userId}))'` |
| [myanflix-backend/src/finance-settings/finance-settings.service.ts:30](../src/finance-settings/finance-settings.service.ts#L30) | `FinanceSettingsService.getOrCreate` | `financeSettings.findFirst` |
| [myanflix-backend/src/finance-settings/finance-settings.service.ts:37](../src/finance-settings/finance-settings.service.ts#L37) | `FinanceSettingsService.getOrCreate` | `SQL SELECT pg_advisory_xact_lock(hashtext(${FINANCE_SETTINGS_LOCK_NAMESPACE}))'` |
| [myanflix-backend/src/finance-settings/finance-settings.service.ts:40](../src/finance-settings/finance-settings.service.ts#L40) | `FinanceSettingsService.getOrCreate` | `financeSettings.findFirst` |
| [myanflix-backend/src/finance-settings/finance-settings.service.ts:43](../src/finance-settings/finance-settings.service.ts#L43) | `FinanceSettingsService.getOrCreate` | `financeSettings.create` |
| [myanflix-backend/src/finance-settings/finance-settings.service.ts:71](../src/finance-settings/finance-settings.service.ts#L71) | `FinanceSettingsService.update` | `financeSettings.update` |
| [myanflix-backend/src/finance/finance.service.ts:160](../src/finance/finance.service.ts#L160) | `FinanceService.getRevenueTotals` | `SQL  SELECT sum("amount") AS "total", sum("amount") FILTER (WHERE "createdAt" >= ${startOfMonth()}) AS "month", sum("amount") FILTER (…` |
| [myanflix-backend/src/finance/finance.service.ts:189](../src/finance/finance.service.ts#L189) | `FinanceService.getRevenueTrend` | `SQL  SELECT sum("amount")::numeric AS "amount", min("createdAt") AS "createdAt" FROM "transactions" WHERE "type" IN (${REVENUE_TYPES_S…` |
| [myanflix-backend/src/health/health.service.ts:53](../src/health/health.service.ts#L53) | `HealthService.databaseReachable` | `SQL SELECT 1'.then( () => 'ok' as const, (error: unknown) => { if (!settled) { this.logger.warn('Database probe failed: ${describe(err…` |
| [myanflix-backend/src/health/health.service.ts:53](../src/health/health.service.ts#L53) | `HealthService.databaseReachable` | `SQL SELECT 1'` |
| [myanflix-backend/src/home/home-promos.service.ts:227](../src/home/home-promos.service.ts#L227) | `HomePromosService.create` | `SQL SELECT pg_advisory_xact_lock(hashtext(${homePromoListLockKey(dto.kind)}))'` |
| [myanflix-backend/src/home/home-promos.service.ts:341](../src/home/home-promos.service.ts#L341) | `HomePromosService.reorder` | `SQL SELECT pg_advisory_xact_lock(hashtext(${homePromoListLockKey(dto.kind)}))'` |
| [myanflix-backend/src/home/home-promos.service.ts:415](../src/home/home-promos.service.ts#L415) | `HomePromosService.updateSettings` | `SQL SELECT pg_advisory_xact_lock(hashtext(${HOME_SETTINGS_LOCK_NAMESPACE}))'` |
| [myanflix-backend/src/levels/levels.service.ts:261](../src/levels/levels.service.ts#L261) | `LevelsService.getUserLevelStatus` | `transaction.aggregate` |
| [myanflix-backend/src/levels/levels.service.ts:298](../src/levels/levels.service.ts#L298) | `LevelsService.getLevelsForUsers` | `transaction.groupBy` |
| [myanflix-backend/src/lottery/analytics/lottery-activity.service.ts:80](../src/lottery/analytics/lottery-activity.service.ts#L80) | `LotteryActivityService.record` | `lotteryActivity.upsert` |
| [myanflix-backend/src/lottery/analytics/lottery-activity.service.ts:108](../src/lottery/analytics/lottery-activity.service.ts#L108) | `LotteryActivityService.firstActivityAt` | `lotteryActivity.aggregate` |
| [myanflix-backend/src/lottery/analytics/lottery-analytics.service.ts:631](../src/lottery/analytics/lottery-analytics.service.ts#L631) | `LotteryAnalyticsService.trackedIn` | `lotteryActivity.findFirst` |
| [myanflix-backend/src/lottery/analytics/lottery-analytics.service.ts:1018](../src/lottery/analytics/lottery-analytics.service.ts#L1018) | `LotteryAnalyticsService.beforeClose` | `lotteryDraw.findUnique` |
| [myanflix-backend/src/lottery/analytics/lottery-analytics.service.ts:1021](../src/lottery/analytics/lottery-analytics.service.ts#L1021) | `LotteryAnalyticsService.beforeClose` | `lotteryDraw.findFirst` |
| [myanflix-backend/src/lottery/analytics/lottery-analytics.service.ts:1071](../src/lottery/analytics/lottery-analytics.service.ts#L1071) | `LotteryAnalyticsService.draws` | `lotteryDraw.findMany` |
| [myanflix-backend/src/lottery/analytics/lottery-analytics.service.ts:1076](../src/lottery/analytics/lottery-analytics.service.ts#L1076) | `LotteryAnalyticsService.draws` | `lotteryDraw.count` |
| [myanflix-backend/src/lottery/analytics/lottery-analytics.service.ts:1129](../src/lottery/analytics/lottery-analytics.service.ts#L1129) | `LotteryAnalyticsService.run` | `SQL this.prisma.$queryRaw<T[]>(query)` |
| [myanflix-backend/src/lottery/claims/lottery-claim-expiry.service.ts:30](../src/lottery/claims/lottery-claim-expiry.service.ts#L30) | `LotteryClaimExpiryService.run` | `lotteryPayout.updateMany` |
| [myanflix-backend/src/lottery/claims/lottery-claims-admin.service.ts:285](../src/lottery/claims/lottery-claims-admin.service.ts#L285) | `LotteryClaimsAdminService.list` | `SQL /* lottery-claims:list */ WITH rows AS (${rowsSql}) SELECT r."id", r."key", r."status", r."drawId", r."userId", r."ticketsCount", …` |
| [myanflix-backend/src/lottery/claims/lottery-claims-admin.service.ts:295](../src/lottery/claims/lottery-claims-admin.service.ts#L295) | `LotteryClaimsAdminService.list` | `SQL /* lottery-claims:count */ WITH rows AS (${rowsSql}) SELECT COUNT(*)::int AS "total" FROM rows r', )` |
| [myanflix-backend/src/lottery/claims/lottery-claims-admin.service.ts:324](../src/lottery/claims/lottery-claims-admin.service.ts#L324) | `LotteryClaimsAdminService.summary` | `SQL /* lottery-claims:summary */ SELECT (SELECT COUNT(*)::int FROM "lottery_claims" c WHERE c."status" = ${CLAIM_STATUS_SQL.requested}…` |
| [myanflix-backend/src/lottery/claims/lottery-claims-admin.service.ts:367](../src/lottery/claims/lottery-claims-admin.service.ts#L367) | `LotteryClaimsAdminService.detail` | `lotteryClaim.findUnique` |
| [myanflix-backend/src/lottery/claims/lottery-claims-admin.service.ts:373](../src/lottery/claims/lottery-claims-admin.service.ts#L373) | `LotteryClaimsAdminService.detail` | `wallet.findUnique` |
| [myanflix-backend/src/lottery/claims/lottery-claims-admin.service.ts:377](../src/lottery/claims/lottery-claims-admin.service.ts#L377) | `LotteryClaimsAdminService.detail` | `lotteryClaim.count` |
| [myanflix-backend/src/lottery/claims/lottery-claims-admin.service.ts:384](../src/lottery/claims/lottery-claims-admin.service.ts#L384) | `LotteryClaimsAdminService.detail` | `lotteryClaim.count` |
| [myanflix-backend/src/lottery/claims/lottery-claims-admin.service.ts:444](../src/lottery/claims/lottery-claims-admin.service.ts#L444) | `LotteryClaimsAdminService.confirm` | `lotteryPayout.aggregate` |
| [myanflix-backend/src/lottery/claims/lottery-claims-admin.service.ts:477](../src/lottery/claims/lottery-claims-admin.service.ts#L477) | `LotteryClaimsAdminService.confirm` | `transaction.create` |
| [myanflix-backend/src/lottery/claims/lottery-claims-admin.service.ts:488](../src/lottery/claims/lottery-claims-admin.service.ts#L488) | `LotteryClaimsAdminService.confirm` | `lotteryPayout.updateMany` |
| [myanflix-backend/src/lottery/claims/lottery-claims-admin.service.ts:492](../src/lottery/claims/lottery-claims-admin.service.ts#L492) | `LotteryClaimsAdminService.confirm` | `lotteryClaim.update` |
| [myanflix-backend/src/lottery/claims/lottery-claims-admin.service.ts:502](../src/lottery/claims/lottery-claims-admin.service.ts#L502) | `LotteryClaimsAdminService.confirm` | `SQL UPDATE "lottery_draws" SET "prizesPaidKs" = COALESCE("prizesPaidKs", 0) + ${claim.ks.toFixed(2)}::numeric WHERE "id" = ${claim.dra…` |
| [myanflix-backend/src/lottery/claims/lottery-claims-admin.service.ts:545](../src/lottery/claims/lottery-claims-admin.service.ts#L545) | `LotteryClaimsAdminService.reject` | `lotteryPayout.updateMany` |
| [myanflix-backend/src/lottery/claims/lottery-claims-admin.service.ts:549](../src/lottery/claims/lottery-claims-admin.service.ts#L549) | `LotteryClaimsAdminService.reject` | `lotteryClaim.update` |
| [myanflix-backend/src/lottery/claims/lottery-claims-admin.service.ts:586](../src/lottery/claims/lottery-claims-admin.service.ts#L586) | `LotteryClaimsAdminService.reopen` | `lotteryPayout.updateMany` |
| [myanflix-backend/src/lottery/claims/lottery-claims-admin.service.ts:590](../src/lottery/claims/lottery-claims-admin.service.ts#L590) | `LotteryClaimsAdminService.reopen` | `lotteryClaim.update` |
| [myanflix-backend/src/lottery/claims/lottery-claims-admin.service.ts:796](../src/lottery/claims/lottery-claims-admin.service.ts#L796) | `LotteryClaimsAdminService.lockClaim` | `SQL SELECT "id" FROM "lottery_claims" WHERE "id" = ${id} FOR UPDATE'` |
| [myanflix-backend/src/lottery/claims/lottery-claims-admin.service.ts:797](../src/lottery/claims/lottery-claims-admin.service.ts#L797) | `LotteryClaimsAdminService.lockClaim` | `lotteryClaim.findUnique` |
| [myanflix-backend/src/lottery/claims/lottery-claims.service.ts:143](../src/lottery/claims/lottery-claims.service.ts#L143) | `LotteryClaimsService.listMine` | `lotteryClaim.findMany` |
| [myanflix-backend/src/lottery/claims/lottery-claims.service.ts:150](../src/lottery/claims/lottery-claims.service.ts#L150) | `LotteryClaimsService.listMine` | `lotteryClaim.count` |
| [myanflix-backend/src/lottery/claims/lottery-claims.service.ts:210](../src/lottery/claims/lottery-claims.service.ts#L210) | `LotteryClaimsService.createClaim` | `lotteryDraw.findUniqueOrThrow` |
| [myanflix-backend/src/lottery/claims/lottery-claims.service.ts:231](../src/lottery/claims/lottery-claims.service.ts#L231) | `LotteryClaimsService.createClaim` | `lotteryClaim.findUnique` |
| [myanflix-backend/src/lottery/claims/lottery-claims.service.ts:256](../src/lottery/claims/lottery-claims.service.ts#L256) | `LotteryClaimsService.createClaim` | `lotteryPayout.findMany` |
| [myanflix-backend/src/lottery/claims/lottery-claims.service.ts:275](../src/lottery/claims/lottery-claims.service.ts#L275) | `LotteryClaimsService.createClaim` | `lotteryClaim.create` |
| [myanflix-backend/src/lottery/claims/lottery-claims.service.ts:287](../src/lottery/claims/lottery-claims.service.ts#L287) | `LotteryClaimsService.createClaim` | `lotteryPayout.updateMany` |
| [myanflix-backend/src/lottery/claims/lottery-claims.service.ts:314](../src/lottery/claims/lottery-claims.service.ts#L314) | `LotteryClaimsService.viewFor` | `lotteryPayout.findMany` |
| [myanflix-backend/src/lottery/claims/lottery-claims.service.ts:319](../src/lottery/claims/lottery-claims.service.ts#L319) | `LotteryClaimsService.viewFor` | `lotteryClaim.findUnique` |
| [myanflix-backend/src/lottery/claims/lottery-claims.service.ts:411](../src/lottery/claims/lottery-claims.service.ts#L411) | `LotteryClaimsService.findDrawByNo` | `lotteryDraw.findUnique` |
| [myanflix-backend/src/lottery/claims/lottery-claims.service.ts:420](../src/lottery/claims/lottery-claims.service.ts#L420) | `LotteryClaimsService.lockRow` | `SQL SELECT "id" FROM "lottery_draws" WHERE "id" = ${id} FOR UPDATE'` |
| [myanflix-backend/src/lottery/lottery-draw-closer.service.ts:40](../src/lottery/lottery-draw-closer.service.ts#L40) | `LotteryDrawCloserService.closeDueDraws` | `lotteryDraw.findMany` |
| [myanflix-backend/src/lottery/lottery-draw-closer.service.ts:81](../src/lottery/lottery-draw-closer.service.ts#L81) | `LotteryDrawCloserService.closeOne` | `lotteryDraw.updateMany` |
| [myanflix-backend/src/lottery/lottery-draw-closer.service.ts:86](../src/lottery/lottery-draw-closer.service.ts#L86) | `LotteryDrawCloserService.closeOne` | `lotteryDraw.findUniqueOrThrow` |
| [myanflix-backend/src/lottery/lottery-draws-admin.service.ts:175](../src/lottery/lottery-draws-admin.service.ts#L175) | `LotteryDrawsAdminService.list` | `lotteryDraw.findMany` |
| [myanflix-backend/src/lottery/lottery-draws-admin.service.ts:181](../src/lottery/lottery-draws-admin.service.ts#L181) | `LotteryDrawsAdminService.list` | `lotteryDraw.count` |
| [myanflix-backend/src/lottery/lottery-draws-admin.service.ts:213](../src/lottery/lottery-draws-admin.service.ts#L213) | `LotteryDrawsAdminService.create` | `SQL SELECT pg_advisory_xact_lock(hashtext(${DRAW_CREATE_LOCK_NAMESPACE}))'` |
| [myanflix-backend/src/lottery/lottery-draws-admin.service.ts:216](../src/lottery/lottery-draws-admin.service.ts#L216) | `LotteryDrawsAdminService.create` | `lotteryDraw.aggregate` |
| [myanflix-backend/src/lottery/lottery-draws-admin.service.ts:221](../src/lottery/lottery-draws-admin.service.ts#L221) | `LotteryDrawsAdminService.create` | `lotteryDraw.findUnique` |
| [myanflix-backend/src/lottery/lottery-draws-admin.service.ts:234](../src/lottery/lottery-draws-admin.service.ts#L234) | `LotteryDrawsAdminService.create` | `lotteryDraw.create` |
| [myanflix-backend/src/lottery/lottery-draws-admin.service.ts:268](../src/lottery/lottery-draws-admin.service.ts#L268) | `LotteryDrawsAdminService.findOne` | `lotteryOffSaleNumber.findMany` |
| [myanflix-backend/src/lottery/lottery-draws-admin.service.ts:303](../src/lottery/lottery-draws-admin.service.ts#L303) | `LotteryDrawsAdminService.update` | `lotteryDraw.findUniqueOrThrow` |
| [myanflix-backend/src/lottery/lottery-draws-admin.service.ts:304](../src/lottery/lottery-draws-admin.service.ts#L304) | `LotteryDrawsAdminService.update` | `lotteryTicket.count` |
| [myanflix-backend/src/lottery/lottery-draws-admin.service.ts:368](../src/lottery/lottery-draws-admin.service.ts#L368) | `LotteryDrawsAdminService.update` | `lotteryDraw.update` |
| [myanflix-backend/src/lottery/lottery-draws-admin.service.ts:439](../src/lottery/lottery-draws-admin.service.ts#L439) | `LotteryDrawsAdminService.reopen.refusal` | `lotteryResult.findUnique` |
| [myanflix-backend/src/lottery/lottery-draws-admin.service.ts:464](../src/lottery/lottery-draws-admin.service.ts#L464) | `LotteryDrawsAdminService.setOffSale` | `lotteryOffSaleNumber.findMany` |
| [myanflix-backend/src/lottery/lottery-draws-admin.service.ts:470](../src/lottery/lottery-draws-admin.service.ts#L470) | `LotteryDrawsAdminService.setOffSale` | `lotteryOffSaleNumber.deleteMany` |
| [myanflix-backend/src/lottery/lottery-draws-admin.service.ts:472](../src/lottery/lottery-draws-admin.service.ts#L472) | `LotteryDrawsAdminService.setOffSale` | `lotteryOffSaleNumber.createMany` |
| [myanflix-backend/src/lottery/lottery-draws-admin.service.ts:510](../src/lottery/lottery-draws-admin.service.ts#L510) | `LotteryDrawsAdminService.listTickets` | `lotteryTicket.findMany` |
| [myanflix-backend/src/lottery/lottery-draws-admin.service.ts:521](../src/lottery/lottery-draws-admin.service.ts#L521) | `LotteryDrawsAdminService.listTickets` | `lotteryTicket.count` |
| [myanflix-backend/src/lottery/lottery-draws-admin.service.ts:574](../src/lottery/lottery-draws-admin.service.ts#L574) | `LotteryDrawsAdminService.transition` | `lotteryDraw.updateMany` |
| [myanflix-backend/src/lottery/lottery-draws-admin.service.ts:579](../src/lottery/lottery-draws-admin.service.ts#L579) | `LotteryDrawsAdminService.transition` | `lotteryDraw.findUniqueOrThrow` |
| [myanflix-backend/src/lottery/lottery-draws-admin.service.ts:605](../src/lottery/lottery-draws-admin.service.ts#L605) | `LotteryDrawsAdminService.statsFor` | `SQL  SELECT d."id" AS "drawId", (SELECT COUNT(*)::int FROM "lottery_tickets" t WHERE t."drawId" = d."id") AS "ticketsSold", (SELECT SU…` |
| [myanflix-backend/src/lottery/lottery-draws-admin.service.ts:623](../src/lottery/lottery-draws-admin.service.ts#L623) | `LotteryDrawsAdminService.findRow` | `lotteryDraw.findUnique` |
| [myanflix-backend/src/lottery/lottery-draws-admin.service.ts:630](../src/lottery/lottery-draws-admin.service.ts#L630) | `LotteryDrawsAdminService.lockRow` | `SQL SELECT "id" FROM "lottery_draws" WHERE "id" = ${id} FOR UPDATE'` |
| [myanflix-backend/src/lottery/lottery-draws-admin.service.ts:665](../src/lottery/lottery-draws-admin.service.ts#L665) | `LotteryDrawsAdminService.claimsFor` | `lotteryPayout.groupBy` |
| [myanflix-backend/src/lottery/lottery-draws.service.ts:119](../src/lottery/lottery-draws.service.ts#L119) | `LotteryDrawsService.current` | `lotteryDraw.findFirst` |
| [myanflix-backend/src/lottery/lottery-draws.service.ts:125](../src/lottery/lottery-draws.service.ts#L125) | `LotteryDrawsService.current` | `lotteryDraw.findFirst` |
| [myanflix-backend/src/lottery/lottery-draws.service.ts:129](../src/lottery/lottery-draws.service.ts#L129) | `LotteryDrawsService.current` | `lotteryDraw.findFirst` |
| [myanflix-backend/src/lottery/lottery-draws.service.ts:141](../src/lottery/lottery-draws.service.ts#L141) | `LotteryDrawsService.listPublic` | `lotteryDraw.findMany` |
| [myanflix-backend/src/lottery/lottery-draws.service.ts:146](../src/lottery/lottery-draws.service.ts#L146) | `LotteryDrawsService.listPublic` | `lotteryDraw.count` |
| [myanflix-backend/src/lottery/lottery-draws.service.ts:190](../src/lottery/lottery-draws.service.ts#L190) | `LotteryDrawsService.findRowByDrawNo` | `lotteryDraw.findUnique` |
| [myanflix-backend/src/lottery/lottery-dreams.service.ts:178](../src/lottery/lottery-dreams.service.ts#L178) | `LotteryDreamsService.listPublic` | `lotteryDream.findMany` |
| [myanflix-backend/src/lottery/lottery-dreams.service.ts:192](../src/lottery/lottery-dreams.service.ts#L192) | `LotteryDreamsService.findPublic` | `lotteryDream.findUnique` |
| [myanflix-backend/src/lottery/lottery-dreams.service.ts:220](../src/lottery/lottery-dreams.service.ts#L220) | `LotteryDreamsService.listAdmin` | `lotteryDream.findMany` |
| [myanflix-backend/src/lottery/lottery-dreams.service.ts:232](../src/lottery/lottery-dreams.service.ts#L232) | `LotteryDreamsService.listAdmin` | `lotteryDream.findMany` |
| [myanflix-backend/src/lottery/lottery-dreams.service.ts:238](../src/lottery/lottery-dreams.service.ts#L238) | `LotteryDreamsService.listAdmin` | `lotteryDream.count` |
| [myanflix-backend/src/lottery/lottery-dreams.service.ts:265](../src/lottery/lottery-dreams.service.ts#L265) | `LotteryDreamsService.update` | `lotteryDream.update` |
| [myanflix-backend/src/lottery/lottery-dreams.service.ts:297](../src/lottery/lottery-dreams.service.ts#L297) | `LotteryDreamsService.import` | `lotteryDream.findMany` |
| [myanflix-backend/src/lottery/lottery-dreams.service.ts:384](../src/lottery/lottery-dreams.service.ts#L384) | `LotteryDreamsService.import` | `lotteryDream.update` |
| [myanflix-backend/src/lottery/lottery-dreams.service.ts:410](../src/lottery/lottery-dreams.service.ts#L410) | `LotteryDreamsService.export` | `lotteryDream.findMany` |
| [myanflix-backend/src/lottery/lottery-dreams.service.ts:431](../src/lottery/lottery-dreams.service.ts#L431) | `LotteryDreamsService.findRow` | `lotteryDream.findUnique` |
| [myanflix-backend/src/lottery/lottery-holdings.ts:21](../src/lottery/lottery-holdings.ts#L21) | `heldCounts` | `lotteryTicket.groupBy` |
| [myanflix-backend/src/lottery/lottery-holdings.ts:37](../src/lottery/lottery-holdings.ts#L37) | `offSaleNumbers` | `lotteryOffSaleNumber.findMany` |
| [myanflix-backend/src/lottery/lottery-purchases.service.ts:213](../src/lottery/lottery-purchases.service.ts#L213) | `LotteryPurchasesService.list` | `lotteryPurchase.findMany` |
| [myanflix-backend/src/lottery/lottery-purchases.service.ts:220](../src/lottery/lottery-purchases.service.ts#L220) | `LotteryPurchasesService.list` | `lotteryPurchase.count` |
| [myanflix-backend/src/lottery/lottery-purchases.service.ts:227](../src/lottery/lottery-purchases.service.ts#L227) | `LotteryPurchasesService.findOne` | `lotteryPurchase.findFirst` |
| [myanflix-backend/src/lottery/lottery-purchases.service.ts:274](../src/lottery/lottery-purchases.service.ts#L274) | `LotteryPurchasesService.checkout` | `SQL SELECT "id" FROM "lottery_draws" WHERE "id" = ${found.id} FOR UPDATE'` |
| [myanflix-backend/src/lottery/lottery-purchases.service.ts:282](../src/lottery/lottery-purchases.service.ts#L282) | `LotteryPurchasesService.checkout` | `lotteryDraw.findUniqueOrThrow` |
| [myanflix-backend/src/lottery/lottery-purchases.service.ts:363](../src/lottery/lottery-purchases.service.ts#L363) | `LotteryPurchasesService.checkout` | `transaction.create` |
| [myanflix-backend/src/lottery/lottery-purchases.service.ts:372](../src/lottery/lottery-purchases.service.ts#L372) | `LotteryPurchasesService.checkout` | `lotteryPurchase.create` |
| [myanflix-backend/src/lottery/lottery-purchases.service.ts:388](../src/lottery/lottery-purchases.service.ts#L388) | `LotteryPurchasesService.checkout` | `lotteryDraw.update` |
| [myanflix-backend/src/lottery/lottery-purchases.service.ts:408](../src/lottery/lottery-purchases.service.ts#L408) | `LotteryPurchasesService.checkout` | `lotteryTicket.createMany` |
| [myanflix-backend/src/lottery/lottery-purchases.service.ts:435](../src/lottery/lottery-purchases.service.ts#L435) | `LotteryPurchasesService.findByKey` | `lotteryPurchase.findUnique` |
| [myanflix-backend/src/lottery/lottery-purchases.service.ts:460](../src/lottery/lottery-purchases.service.ts#L460) | `LotteryPurchasesService.debit` | `wallet.findUnique` |
| [myanflix-backend/src/lottery/lottery-purchases.service.ts:508](../src/lottery/lottery-purchases.service.ts#L508) | `LotteryPurchasesService.replay` | `wallet.findUnique` |
| [myanflix-backend/src/lottery/lottery-refs.ts:23](../src/lottery/lottery-refs.ts#L23) | `nextPurchaseRefSeq` | `SQL SELECT nextval('lottery_purchase_ref_seq') AS seq'` |
| [myanflix-backend/src/lottery/lottery-settings.service.ts:79](../src/lottery/lottery-settings.service.ts#L79) | `LotterySettingsService.getOrCreate` | `lotterySettings.findFirst` |
| [myanflix-backend/src/lottery/lottery-settings.service.ts:85](../src/lottery/lottery-settings.service.ts#L85) | `LotterySettingsService.getOrCreate` | `SQL SELECT pg_advisory_xact_lock(hashtext(${LOTTERY_SETTINGS_LOCK_NAMESPACE}))'` |
| [myanflix-backend/src/lottery/lottery-settings.service.ts:86](../src/lottery/lottery-settings.service.ts#L86) | `LotterySettingsService.getOrCreate` | `lotterySettings.findFirst` |
| [myanflix-backend/src/lottery/lottery-settings.service.ts:90](../src/lottery/lottery-settings.service.ts#L90) | `LotterySettingsService.getOrCreate` | `lotterySettings.create` |
| [myanflix-backend/src/lottery/lottery-settings.service.ts:166](../src/lottery/lottery-settings.service.ts#L166) | `LotterySettingsService.update` | `lotterySettings.update` |
| [myanflix-backend/src/lottery/lottery-tickets.service.ts:77](../src/lottery/lottery-tickets.service.ts#L77) | `LotteryTicketsService.list` | `lotteryTicket.findMany` |
| [myanflix-backend/src/lottery/lottery-tickets.service.ts:84](../src/lottery/lottery-tickets.service.ts#L84) | `LotteryTicketsService.list` | `lotteryTicket.count` |
| [myanflix-backend/src/lottery/lottery-tickets.service.ts:90](../src/lottery/lottery-tickets.service.ts#L90) | `LotteryTicketsService.findOne` | `lotteryTicket.findFirst` |
| [myanflix-backend/src/lottery/results/lottery-public-results.service.ts:78](../src/lottery/results/lottery-public-results.service.ts#L78) | `LotteryPublicResultsService.list` | `lotteryDraw.findMany` |
| [myanflix-backend/src/lottery/results/lottery-public-results.service.ts:85](../src/lottery/results/lottery-public-results.service.ts#L85) | `LotteryPublicResultsService.list` | `lotteryDraw.count` |
| [myanflix-backend/src/lottery/results/lottery-public-results.service.ts:108](../src/lottery/results/lottery-public-results.service.ts#L108) | `LotteryPublicResultsService.winners` | `lotteryPayout.findMany` |
| [myanflix-backend/src/lottery/results/lottery-public-results.service.ts:130](../src/lottery/results/lottery-public-results.service.ts#L130) | `LotteryPublicResultsService.publishedDraw` | `lotteryDraw.findUnique` |
| [myanflix-backend/src/lottery/results/lottery-publish.service.ts:229](../src/lottery/results/lottery-publish.service.ts#L229) | `LotteryPublishService.preview` | `lotteryTicket.findMany` |
| [myanflix-backend/src/lottery/results/lottery-publish.service.ts:316](../src/lottery/results/lottery-publish.service.ts#L316) | `LotteryPublishService.listWinners` | `lotteryPayout.findMany` |
| [myanflix-backend/src/lottery/results/lottery-publish.service.ts:323](../src/lottery/results/lottery-publish.service.ts#L323) | `LotteryPublishService.listWinners` | `lotteryPayout.count` |
| [myanflix-backend/src/lottery/results/lottery-publish.service.ts:370](../src/lottery/results/lottery-publish.service.ts#L370) | `LotteryPublishService.start` | `lotteryDraw.findUniqueOrThrow` |
| [myanflix-backend/src/lottery/results/lottery-publish.service.ts:376](../src/lottery/results/lottery-publish.service.ts#L376) | `LotteryPublishService.start` | `lotteryTicket.count` |
| [myanflix-backend/src/lottery/results/lottery-publish.service.ts:421](../src/lottery/results/lottery-publish.service.ts#L421) | `LotteryPublishService.start` | `lotteryTicket.findMany` |
| [myanflix-backend/src/lottery/results/lottery-publish.service.ts:427](../src/lottery/results/lottery-publish.service.ts#L427) | `LotteryPublishService.start` | `lotteryDraw.update` |
| [myanflix-backend/src/lottery/results/lottery-publish.service.ts:436](../src/lottery/results/lottery-publish.service.ts#L436) | `LotteryPublishService.start` | `lotteryResult.update` |
| [myanflix-backend/src/lottery/results/lottery-publish.service.ts:464](../src/lottery/results/lottery-publish.service.ts#L464) | `LotteryPublishService.settleChunk` | `lotteryTicket.findMany` |
| [myanflix-backend/src/lottery/results/lottery-publish.service.ts:485](../src/lottery/results/lottery-publish.service.ts#L485) | `LotteryPublishService.settleChunk` | `lotteryTicket.updateMany` |
| [myanflix-backend/src/lottery/results/lottery-publish.service.ts:509](../src/lottery/results/lottery-publish.service.ts#L509) | `LotteryPublishService.award` | `lotteryTicket.update` |
| [myanflix-backend/src/lottery/results/lottery-publish.service.ts:513](../src/lottery/results/lottery-publish.service.ts#L513) | `LotteryPublishService.award` | `lotteryPayout.create` |
| [myanflix-backend/src/lottery/results/lottery-publish.service.ts:552](../src/lottery/results/lottery-publish.service.ts#L552) | `LotteryPublishService.finish` | `lotteryPayout.aggregate` |
| [myanflix-backend/src/lottery/results/lottery-publish.service.ts:563](../src/lottery/results/lottery-publish.service.ts#L563) | `LotteryPublishService.finish` | `lotteryPayout.aggregate` |
| [myanflix-backend/src/lottery/results/lottery-publish.service.ts:571](../src/lottery/results/lottery-publish.service.ts#L571) | `LotteryPublishService.finish` | `lotteryDraw.updateMany` |
| [myanflix-backend/src/lottery/results/lottery-publish.service.ts:576](../src/lottery/results/lottery-publish.service.ts#L576) | `LotteryPublishService.finish` | `lotteryDraw.findUniqueOrThrow` |
| [myanflix-backend/src/lottery/results/lottery-publish.service.ts:620](../src/lottery/results/lottery-publish.service.ts#L620) | `LotteryPublishService.incomplete` | `lotteryTicket.count` |
| [myanflix-backend/src/lottery/results/lottery-publish.service.ts:632](../src/lottery/results/lottery-publish.service.ts#L632) | `LotteryPublishService.findDraw` | `lotteryDraw.findUnique` |
| [myanflix-backend/src/lottery/results/lottery-publish.service.ts:639](../src/lottery/results/lottery-publish.service.ts#L639) | `LotteryPublishService.lockRow` | `SQL SELECT "id" FROM "lottery_draws" WHERE "id" = ${id} FOR UPDATE'` |
| [myanflix-backend/src/lottery/results/lottery-results-fetcher.service.ts:93](../src/lottery/results/lottery-results-fetcher.service.ts#L93) | `LotteryResultsFetcherService.sweep` | `lotteryDraw.findMany` |
| [myanflix-backend/src/lottery/results/lottery-results-fetcher.service.ts:118](../src/lottery/results/lottery-results-fetcher.service.ts#L118) | `LotteryResultsFetcherService.sweep` | `lotteryDraw.findUnique` |
| [myanflix-backend/src/lottery/results/lottery-results.service.ts:150](../src/lottery/results/lottery-results.service.ts#L150) | `LotteryResultsService.getOrCreateRow` | `lotteryResult.upsert` |
| [myanflix-backend/src/lottery/results/lottery-results.service.ts:225](../src/lottery/results/lottery-results.service.ts#L225) | `LotteryResultsService.applyOutcome` | `lotteryResult.findUniqueOrThrow` |
| [myanflix-backend/src/lottery/results/lottery-results.service.ts:231](../src/lottery/results/lottery-results.service.ts#L231) | `LotteryResultsService.applyOutcome` | `lotteryDraw.findUniqueOrThrow` |
| [myanflix-backend/src/lottery/results/lottery-results.service.ts:241](../src/lottery/results/lottery-results.service.ts#L241) | `LotteryResultsService.applyOutcome` | `lotteryResult.update` |
| [myanflix-backend/src/lottery/results/lottery-results.service.ts:258](../src/lottery/results/lottery-results.service.ts#L258) | `LotteryResultsService.applyOutcome` | `lotteryResult.update` |
| [myanflix-backend/src/lottery/results/lottery-results.service.ts:276](../src/lottery/results/lottery-results.service.ts#L276) | `LotteryResultsService.applyOutcome` | `lotteryResult.update` |
| [myanflix-backend/src/lottery/results/lottery-results.service.ts:345](../src/lottery/results/lottery-results.service.ts#L345) | `LotteryResultsService.enter` | `lotteryDraw.findUniqueOrThrow` |
| [myanflix-backend/src/lottery/results/lottery-results.service.ts:354](../src/lottery/results/lottery-results.service.ts#L354) | `LotteryResultsService.enter` | `lotteryResult.update` |
| [myanflix-backend/src/lottery/results/lottery-results.service.ts:483](../src/lottery/results/lottery-results.service.ts#L483) | `LotteryResultsService.findDraw` | `lotteryDraw.findUnique` |
| [myanflix-backend/src/lottery/results/lottery-results.service.ts:505](../src/lottery/results/lottery-results.service.ts#L505) | `LotteryResultsService.lockDraw` | `SQL SELECT "id" FROM "lottery_draws" WHERE "id" = ${id} FOR UPDATE'` |
| [myanflix-backend/src/lucky-draw/lucky.service.ts:61](../src/lucky-draw/lucky.service.ts#L61) | `LuckyService.create` | `SQL SELECT pg_advisory_xact_lock(hashtext('lucky-create'), hashtext(${id}))'` |
| [myanflix-backend/src/lucky-draw/lucky.service.ts:62](../src/lucky-draw/lucky.service.ts#L62) | `LuckyService.create` | `luckyCampaign.findUnique` |
| [myanflix-backend/src/lucky-draw/lucky.service.ts:86](../src/lucky-draw/lucky.service.ts#L86) | `LuckyService.create` | `luckyCampaign.create` |
| [myanflix-backend/src/lucky-draw/lucky.service.ts:113](../src/lucky-draw/lucky.service.ts#L113) | `LuckyService.list` | `luckyCampaign.findMany` |
| [myanflix-backend/src/lucky-draw/lucky.service.ts:137](../src/lucky-draw/lucky.service.ts#L137) | `LuckyService.list` | `luckyCampaign.findMany` |
| [myanflix-backend/src/lucky-draw/lucky.service.ts:138](../src/lucky-draw/lucky.service.ts#L138) | `LuckyService.list` | `luckyCampaign.count` |
| [myanflix-backend/src/lucky-draw/lucky.service.ts:151](../src/lucky-draw/lucky.service.ts#L151) | `LuckyService.list` | `luckyCampaign.findMany` |
| [myanflix-backend/src/lucky-draw/lucky.service.ts:160](../src/lucky-draw/lucky.service.ts#L160) | `LuckyService.adminCampaigns` | `SQL  SELECT p."campaignId", SUM(t.amount) AS "revenueKs", COUNT(DISTINCT p."userId")::int AS buyers FROM lucky_purchases p JOIN transa…` |
| [myanflix-backend/src/lucky-draw/lucky.service.ts:183](../src/lucky-draw/lucky.service.ts#L183) | `LuckyService.adminCampaigns` | `luckyTicket.findMany` |
| [myanflix-backend/src/lucky-draw/lucky.service.ts:221](../src/lucky-draw/lucky.service.ts#L221) | `LuckyService.campaign` | `luckyCampaign.findUnique` |
| [myanflix-backend/src/lucky-draw/lucky.service.ts:226](../src/lucky-draw/lucky.service.ts#L226) | `LuckyService.locked` | `SQL SELECT id FROM lucky_campaigns WHERE id=${id} FOR UPDATE'` |
| [myanflix-backend/src/lucky-draw/lucky.service.ts:230](../src/lucky-draw/lucky.service.ts#L230) | `LuckyService.numbers` | `luckyTicket.findMany` |
| [myanflix-backend/src/lucky-draw/lucky.service.ts:241](../src/lucky-draw/lucky.service.ts#L241) | `LuckyService.detail` | `luckyTicket.findMany` |
| [myanflix-backend/src/lucky-draw/lucky.service.ts:279](../src/lucky-draw/lucky.service.ts#L279) | `LuckyService.tickets` | `luckyTicket.findMany` |
| [myanflix-backend/src/lucky-draw/lucky.service.ts:294](../src/lucky-draw/lucky.service.ts#L294) | `LuckyService.tickets` | `luckyTicket.count` |
| [myanflix-backend/src/lucky-draw/lucky.service.ts:302](../src/lucky-draw/lucky.service.ts#L302) | `LuckyService.seal` | `luckyCampaign.update` |
| [myanflix-backend/src/lucky-draw/lucky.service.ts:313](../src/lucky-draw/lucky.service.ts#L313) | `LuckyService.closeDue` | `luckyCampaign.findMany` |
| [myanflix-backend/src/lucky-draw/lucky.service.ts:331](../src/lucky-draw/lucky.service.ts#L331) | `LuckyService.buy` | `luckyPurchase.findUnique` |
| [myanflix-backend/src/lucky-draw/lucky.service.ts:359](../src/lucky-draw/lucky.service.ts#L359) | `LuckyService.buy` | `luckyTicket.findMany` |
| [myanflix-backend/src/lucky-draw/lucky.service.ts:379](../src/lucky-draw/lucky.service.ts#L379) | `LuckyService.buy` | `transaction.create` |
| [myanflix-backend/src/lucky-draw/lucky.service.ts:387](../src/lucky-draw/lucky.service.ts#L387) | `LuckyService.buy` | `luckyPurchase.create` |
| [myanflix-backend/src/lucky-draw/lucky.service.ts:395](../src/lucky-draw/lucky.service.ts#L395) | `LuckyService.buy` | `luckyTicket.createMany` |
| [myanflix-backend/src/lucky-draw/lucky.service.ts:402](../src/lucky-draw/lucky.service.ts#L402) | `LuckyService.buy` | `luckyCampaign.update` |
| [myanflix-backend/src/lucky-draw/lucky.service.ts:462](../src/lucky-draw/lucky.service.ts#L462) | `LuckyService.draw` | `luckyCampaign.update` |
| [myanflix-backend/src/movies/movies.service.ts:412](../src/movies/movies.service.ts#L412) | `MoviesService.getRecommendations` | `SQL  WITH preferences AS (SELECT ${JSON.stringify(weights)}::jsonb AS weights) SELECT movie.id FROM movies AS movie CROSS JOIN prefere…` |
| [myanflix-backend/src/otp/otp.service.ts:121](../src/otp/otp.service.ts#L121) | `OtpService.requestOtp` | `SQL SELECT pg_advisory_xact_lock(hashtext('otp_codes.request'), hashtext(${phone}))'` |
| [myanflix-backend/src/payment-accounts/payment-account-ledger.service.ts:72](../src/payment-accounts/payment-account-ledger.service.ts#L72) | `PaymentAccountLedgerService.recordManualEntry` | `SQL SELECT pg_advisory_xact_lock(hashtext('manual-ledger'), hashtext(${manualRequestKey}))'` |
| [myanflix-backend/src/payment-accounts/payment-account-ledger.service.ts:73](../src/payment-accounts/payment-account-ledger.service.ts#L73) | `PaymentAccountLedgerService.recordManualEntry` | `paymentAccount.findUnique` |
| [myanflix-backend/src/payment-accounts/payment-account-ledger.service.ts:78](../src/payment-accounts/payment-account-ledger.service.ts#L78) | `PaymentAccountLedgerService.recordManualEntry` | `paymentAccountTransaction.findUnique` |
| [myanflix-backend/src/payment-accounts/payment-account-ledger.service.ts:157](../src/payment-accounts/payment-account-ledger.service.ts#L157) | `PaymentAccountLedgerService.syncDepositLink` | `deposit.updateMany` |
| [myanflix-backend/src/payment-accounts/payment-account-ledger.service.ts:204](../src/payment-accounts/payment-account-ledger.service.ts#L204) | `PaymentAccountLedgerService.syncWithdrawalLink` | `withdrawal.updateMany` |
| [myanflix-backend/src/payment-accounts/payment-account-ledger.service.ts:262](../src/payment-accounts/payment-account-ledger.service.ts#L262) | `PaymentAccountLedgerService.applyMovement` | `paymentAccount.update` |
| [myanflix-backend/src/payment-accounts/payment-account-ledger.service.ts:277](../src/payment-accounts/payment-account-ledger.service.ts#L277) | `PaymentAccountLedgerService.applyMovement` | `paymentAccountTransaction.create` |
| [myanflix-backend/src/payment-accounts/payment-accounts.service.ts:162](../src/payment-accounts/payment-accounts.service.ts#L162) | `PaymentAccountsService.findAll` | `paymentAccount.findMany` |
| [myanflix-backend/src/payment-accounts/payment-accounts.service.ts:169](../src/payment-accounts/payment-accounts.service.ts#L169) | `PaymentAccountsService.findAll` | `paymentAccount.findMany` |
| [myanflix-backend/src/payment-accounts/payment-accounts.service.ts:177](../src/payment-accounts/payment-accounts.service.ts#L177) | `PaymentAccountsService.getTypes` | `paymentMethodType.findMany` |
| [myanflix-backend/src/payment-accounts/payment-accounts.service.ts:184](../src/payment-accounts/payment-accounts.service.ts#L184) | `PaymentAccountsService.createType` | `paymentMethodType.findUnique` |
| [myanflix-backend/src/payment-accounts/payment-accounts.service.ts:192](../src/payment-accounts/payment-accounts.service.ts#L192) | `PaymentAccountsService.createType` | `paymentMethodType.create` |
| [myanflix-backend/src/payment-accounts/payment-accounts.service.ts:222](../src/payment-accounts/payment-accounts.service.ts#L222) | `PaymentAccountsService.updateType` | `paymentMethodType.findUnique` |
| [myanflix-backend/src/payment-accounts/payment-accounts.service.ts:229](../src/payment-accounts/payment-accounts.service.ts#L229) | `PaymentAccountsService.updateType` | `paymentMethodType.findUnique` |
| [myanflix-backend/src/payment-accounts/payment-accounts.service.ts:245](../src/payment-accounts/payment-accounts.service.ts#L245) | `PaymentAccountsService.updateType` | `paymentAccount.updateMany` |
| [myanflix-backend/src/payment-accounts/payment-accounts.service.ts:249](../src/payment-accounts/payment-accounts.service.ts#L249) | `PaymentAccountsService.updateType` | `paymentMethodType.update` |
| [myanflix-backend/src/payment-accounts/payment-accounts.service.ts:281](../src/payment-accounts/payment-accounts.service.ts#L281) | `PaymentAccountsService.updateType` | `paymentMethodType.update` |
| [myanflix-backend/src/payment-accounts/payment-accounts.service.ts:299](../src/payment-accounts/payment-accounts.service.ts#L299) | `PaymentAccountsService.removeType` | `paymentMethodType.findUnique` |
| [myanflix-backend/src/payment-accounts/payment-accounts.service.ts:304](../src/payment-accounts/payment-accounts.service.ts#L304) | `PaymentAccountsService.removeType` | `paymentAccount.count` |
| [myanflix-backend/src/payment-accounts/payment-accounts.service.ts:313](../src/payment-accounts/payment-accounts.service.ts#L313) | `PaymentAccountsService.removeType` | `paymentMethodType.delete` |
| [myanflix-backend/src/payment-accounts/payment-accounts.service.ts:343](../src/payment-accounts/payment-accounts.service.ts#L343) | `PaymentAccountsService.findOne` | `paymentAccount.findUnique` |
| [myanflix-backend/src/payment-accounts/payment-accounts.service.ts:352](../src/payment-accounts/payment-accounts.service.ts#L352) | `PaymentAccountsService.create` | `paymentAccount.create` |
| [myanflix-backend/src/payment-accounts/payment-accounts.service.ts:382](../src/payment-accounts/payment-accounts.service.ts#L382) | `PaymentAccountsService.update` | `paymentAccount.findUnique` |
| [myanflix-backend/src/payment-accounts/payment-accounts.service.ts:387](../src/payment-accounts/payment-accounts.service.ts#L387) | `PaymentAccountsService.update` | `paymentAccount.update` |
| [myanflix-backend/src/payment-accounts/payment-accounts.service.ts:413](../src/payment-accounts/payment-accounts.service.ts#L413) | `PaymentAccountsService.remove` | `paymentAccount.findUnique` |
| [myanflix-backend/src/payment-accounts/payment-accounts.service.ts:420](../src/payment-accounts/payment-accounts.service.ts#L420) | `PaymentAccountsService.remove` | `paymentAccountTransaction.findFirst` |
| [myanflix-backend/src/payment-accounts/payment-accounts.service.ts:436](../src/payment-accounts/payment-accounts.service.ts#L436) | `PaymentAccountsService.remove` | `bankTransaction.findFirst` |
| [myanflix-backend/src/payment-accounts/payment-accounts.service.ts:447](../src/payment-accounts/payment-accounts.service.ts#L447) | `PaymentAccountsService.remove` | `paymentAccount.delete` |
| [myanflix-backend/src/payment-accounts/payment-accounts.service.ts:552](../src/payment-accounts/payment-accounts.service.ts#L552) | `PaymentAccountsService.queryTransactions` | `paymentAccountTransaction.findMany` |
| [myanflix-backend/src/payment-accounts/payment-accounts.service.ts:559](../src/payment-accounts/payment-accounts.service.ts#L559) | `PaymentAccountsService.queryTransactions` | `paymentAccountTransaction.count` |
| [myanflix-backend/src/payment-accounts/payment-accounts.service.ts:635](../src/payment-accounts/payment-accounts.service.ts#L635) | `PaymentAccountsService.assertExists` | `paymentAccount.findUnique` |
| [myanflix-backend/src/prisma/create-superadmin.ts:215](../src/prisma/create-superadmin.ts#L215) | `createSuperAdmin` | `wallet.create` |
| [myanflix-backend/src/prisma/seed-users.ts:129](../src/prisma/seed-users.ts#L129) | `main` | `wallet.upsert` |
| [myanflix-backend/src/prisma/seed.ts:53](../src/prisma/seed.ts#L53) | `resetData` | `withdrawal.deleteMany` |
| [myanflix-backend/src/prisma/seed.ts:54](../src/prisma/seed.ts#L54) | `resetData` | `walletAdjustment.deleteMany` |
| [myanflix-backend/src/prisma/seed.ts:55](../src/prisma/seed.ts#L55) | `resetData` | `deposit.deleteMany` |
| [myanflix-backend/src/prisma/seed.ts:57](../src/prisma/seed.ts#L57) | `resetData` | `transaction.deleteMany` |
| [myanflix-backend/src/prisma/seed.ts:59](../src/prisma/seed.ts#L59) | `resetData` | `userSubscription.deleteMany` |
| [myanflix-backend/src/prisma/seed.ts:60](../src/prisma/seed.ts#L60) | `resetData` | `subscriptionPlan.deleteMany` |
| [myanflix-backend/src/prisma/seed.ts:61](../src/prisma/seed.ts#L61) | `resetData` | `uploadSession.deleteMany` |
| [myanflix-backend/src/prisma/seed.ts:64](../src/prisma/seed.ts#L64) | `resetData` | `wallet.deleteMany` |
| [myanflix-backend/src/prisma/seed.ts:158](../src/prisma/seed.ts#L158) | `seedUsers` | `wallet.create` |
| [myanflix-backend/src/prisma/seed.ts:420](../src/prisma/seed.ts#L420) | `seedSubscriptionPlans` | `subscriptionPlan.create` |
| [myanflix-backend/src/prisma/seed.ts:423](../src/prisma/seed.ts#L423) | `seedSubscriptionPlans` | `subscriptionPlan.create` |
| [myanflix-backend/src/prisma/seed.ts:426](../src/prisma/seed.ts#L426) | `seedSubscriptionPlans` | `subscriptionPlan.create` |
| [myanflix-backend/src/prisma/seed.ts:484](../src/prisma/seed.ts#L484) | `seedCommerceAndHistory` | `wallet.update` |
| [myanflix-backend/src/prisma/seed.ts:489](../src/prisma/seed.ts#L489) | `seedCommerceAndHistory` | `transaction.create` |
| [myanflix-backend/src/prisma/seed.ts:510](../src/prisma/seed.ts#L510) | `seedCommerceAndHistory` | `transaction.create` |
| [myanflix-backend/src/prisma/seed.ts:538](../src/prisma/seed.ts#L538) | `seedCommerceAndHistory` | `userSubscription.create` |
| [myanflix-backend/src/prisma/seed.ts:547](../src/prisma/seed.ts#L547) | `seedCommerceAndHistory` | `transaction.create` |
| [myanflix-backend/src/sms-gateway/sms-device-binding.service.ts:113](../src/sms-gateway/sms-device-binding.service.ts#L113) | `SmsDeviceBindingService.pinIfEmpty` | `SQL  INSERT INTO "sms_gateway_binding" ("id", "deviceId", "pinnedAt", "rejectedCount", "createdAt", "updatedAt") VALUES (${BINDING_ID}…` |
| [myanflix-backend/src/sms-gateway/sms-gateway.service.ts:248](../src/sms-gateway/sms-gateway.service.ts#L248) | `SmsGatewayService.enqueueWithin` | `SQL SELECT pg_advisory_xact_lock(hashtext('sms_messages.enqueue'))'` |
| [myanflix-backend/src/sms-gateway/sms-gateway.service.ts:271](../src/sms-gateway/sms-gateway.service.ts#L271) | `SmsGatewayService.enqueueWithin` | `SQL  INSERT INTO "sms_messages" ("id", "otpCodeId", "phone", "body", "status", "expiresAt", "createdAt", "updatedAt") VALUES ( ${id}::…` |
| [myanflix-backend/src/sms-gateway/sms-gateway.service.ts:440](../src/sms-gateway/sms-gateway.service.ts#L440) | `SmsGatewayService.leaseNext` | `SQL  UPDATE "sms_messages" SET "status" = 'LEASED'::"SmsMessageStatus", "deviceId" = ${deviceId}, "leasedAt" = ${now}::timestamp(3), "…` |
| [myanflix-backend/src/staff/staff.service.ts:303](../src/staff/staff.service.ts#L303) | `StaffService.remove` | `wallet.deleteMany` |
| [myanflix-backend/src/subscriptions/subscriptions.service.ts:37](../src/subscriptions/subscriptions.service.ts#L37) | `SubscriptionsService.findAllPlans` | `subscriptionPlan.findMany` |
| [myanflix-backend/src/subscriptions/subscriptions.service.ts:50](../src/subscriptions/subscriptions.service.ts#L50) | `SubscriptionsService.createPlan` | `subscriptionPlan.create` |
| [myanflix-backend/src/subscriptions/subscriptions.service.ts:75](../src/subscriptions/subscriptions.service.ts#L75) | `SubscriptionsService.updatePlan` | `subscriptionPlan.findUnique` |
| [myanflix-backend/src/subscriptions/subscriptions.service.ts:81](../src/subscriptions/subscriptions.service.ts#L81) | `SubscriptionsService.updatePlan` | `subscriptionPlan.update` |
| [myanflix-backend/src/subscriptions/subscriptions.service.ts:100](../src/subscriptions/subscriptions.service.ts#L100) | `SubscriptionsService.getMyStatus` | `userSubscription.findFirst` |
| [myanflix-backend/src/subscriptions/subscriptions.service.ts:139](../src/subscriptions/subscriptions.service.ts#L139) | `SubscriptionsService.subscribe` | `SQL SELECT id FROM subscription_plans WHERE id = ${planId} FOR SHARE'` |
| [myanflix-backend/src/subscriptions/subscriptions.service.ts:140](../src/subscriptions/subscriptions.service.ts#L140) | `SubscriptionsService.subscribe` | `subscriptionPlan.findUnique` |
| [myanflix-backend/src/subscriptions/subscriptions.service.ts:157](../src/subscriptions/subscriptions.service.ts#L157) | `SubscriptionsService.subscribe` | `userSubscription.findFirst` |
| [myanflix-backend/src/subscriptions/subscriptions.service.ts:176](../src/subscriptions/subscriptions.service.ts#L176) | `SubscriptionsService.subscribe` | `userSubscription.create` |
| [myanflix-backend/src/subscriptions/subscriptions.service.ts:179](../src/subscriptions/subscriptions.service.ts#L179) | `SubscriptionsService.subscribe` | `transaction.create` |
| [myanflix-backend/src/tmdb/tmdb-fill.service.ts:333](../src/tmdb/tmdb-fill.service.ts#L333) | `TmdbFillService.lock` | `SQL SELECT "id" FROM "movies" WHERE "id" = ${id} FOR UPDATE'` |
| [myanflix-backend/src/tmdb/tmdb-fill.service.ts:370](../src/tmdb/tmdb-fill.service.ts#L370) | `TmdbFillService.lock` | `SQL SELECT "id" FROM "series" WHERE "id" = ${id} FOR UPDATE'` |
| [myanflix-backend/src/tracking/tracking-read.service.ts:942](../src/tracking/tracking-read.service.ts#L942) | `TrackingReadService.countDistinctSearchTerms` | `SQL  SELECT count(DISTINCT "normalizedTerm")::int AS "count" FROM "search_queries" ${whereSql}'` |
| [myanflix-backend/src/transactions/transactions.service.ts:16](../src/transactions/transactions.service.ts#L16) | `TransactionsService.findAll` | `transaction.findMany` |
| [myanflix-backend/src/transactions/transactions.service.ts:25](../src/transactions/transactions.service.ts#L25) | `TransactionsService.findAll` | `transaction.count` |
| [myanflix-backend/src/uploads/multipart-upload.service.ts:158](../src/uploads/multipart-upload.service.ts#L158) | `MultipartUploadService.initMultipart` | `multipartUploadSession.findFirst` |
| [myanflix-backend/src/uploads/multipart-upload.service.ts:199](../src/uploads/multipart-upload.service.ts#L199) | `MultipartUploadService.initMultipart` | `multipartUploadSession.create` |
| [myanflix-backend/src/uploads/multipart-upload.service.ts:316](../src/uploads/multipart-upload.service.ts#L316) | `MultipartUploadService.completeMultipart` | `multipartUploadSession.update` |
| [myanflix-backend/src/uploads/multipart-upload.service.ts:402](../src/uploads/multipart-upload.service.ts#L402) | `MultipartUploadService.abortStaleSessionsForKey` | `multipartUploadSession.findMany` |
| [myanflix-backend/src/uploads/multipart-upload.service.ts:421](../src/uploads/multipart-upload.service.ts#L421) | `MultipartUploadService.markFailed` | `multipartUploadSession.update` |
| [myanflix-backend/src/uploads/multipart-upload.service.ts:428](../src/uploads/multipart-upload.service.ts#L428) | `MultipartUploadService.getSessionOrThrow` | `multipartUploadSession.findUnique` |
| [myanflix-backend/src/uploads/upload-claim.ts:14](../src/uploads/upload-claim.ts#L14) | `withUploadClaim` | `uploadOperationClaim.createMany` |
| [myanflix-backend/src/uploads/upload-claim.ts:23](../src/uploads/upload-claim.ts#L23) | `withUploadClaim` | `uploadOperationClaim.deleteMany` |
| [myanflix-backend/src/uploads/upload-cleanup.service.ts:156](../src/uploads/upload-cleanup.service.ts#L156) | `UploadCleanupService.sweepStaleSessionRows` | `multipartUploadSession.findMany` |
| [myanflix-backend/src/uploads/upload-cleanup.service.ts:167](../src/uploads/upload-cleanup.service.ts#L167) | `UploadCleanupService.sweepStaleSessionRows` | `multipartUploadSession.findFirst` |
| [myanflix-backend/src/uploads/upload-cleanup.service.ts:180](../src/uploads/upload-cleanup.service.ts#L180) | `UploadCleanupService.sweepStaleSessionRows` | `multipartUploadSession.update` |
| [myanflix-backend/src/uploads/upload-cleanup.service.ts:200](../src/uploads/upload-cleanup.service.ts#L200) | `UploadCleanupService.sweepOrphanedMinioUploads` | `multipartUploadSession.findMany` |
| [myanflix-backend/src/uploads/upload-cleanup.service.ts:297](../src/uploads/upload-cleanup.service.ts#L297) | `UploadCleanupService.liveScratchOwners` | `uploadSession.findMany` |
| [myanflix-backend/src/uploads/uploads.service.ts:268](../src/uploads/uploads.service.ts#L268) | `UploadsService.initUpload` | `SQL SELECT pg_advisory_xact_lock(hashtext('upload-init'), hashtext(${dto.movieId}))'` |
| [myanflix-backend/src/uploads/uploads.service.ts:275](../src/uploads/uploads.service.ts#L275) | `UploadsService.initUpload` | `uploadSession.findFirst` |
| [myanflix-backend/src/uploads/uploads.service.ts:312](../src/uploads/uploads.service.ts#L312) | `UploadsService.initUpload` | `uploadSession.create` |
| [myanflix-backend/src/uploads/uploads.service.ts:326](../src/uploads/uploads.service.ts#L326) | `UploadsService.initUpload` | `uploadSession.update` |
| [myanflix-backend/src/uploads/uploads.service.ts:457](../src/uploads/uploads.service.ts#L457) | `UploadsService.assertOpenSessionCapNotReached` | `uploadSession.count` |
| [myanflix-backend/src/uploads/uploads.service.ts:560](../src/uploads/uploads.service.ts#L560) | `UploadsService.runCompleteUpload` | `uploadSession.update` |
| [myanflix-backend/src/uploads/uploads.service.ts:627](../src/uploads/uploads.service.ts#L627) | `UploadsService.runCompleteUpload` | `uploadSession.update` |
| [myanflix-backend/src/uploads/uploads.service.ts:691](../src/uploads/uploads.service.ts#L691) | `UploadsService.completeExternalAssetUpload` | `uploadSession.update` |
| [myanflix-backend/src/uploads/uploads.service.ts:1953](../src/uploads/uploads.service.ts#L1953) | `UploadsService.assertMergedSize` | `uploadSession.update` |
| [myanflix-backend/src/uploads/uploads.service.ts:1971](../src/uploads/uploads.service.ts#L1971) | `UploadsService.getSessionOrThrow` | `uploadSession.findUnique` |
| [myanflix-backend/src/users/account-status-lock.ts:27](../src/users/account-status-lock.ts#L27) | `lockAccountStatus` | `SQL SELECT "status" FROM "users" WHERE "id" = ${userId} FOR SHARE'` |
| [myanflix-backend/src/users/user-money-records.ts:50](../src/users/user-money-records.ts#L50) | `findMoneyRecordKinds` | `wallet.findUnique` |
| [myanflix-backend/src/users/user-money-records.ts:56](../src/users/user-money-records.ts#L56) | `findMoneyRecordKinds` | `transaction.findFirst` |
| [myanflix-backend/src/users/user-money-records.ts:57](../src/users/user-money-records.ts#L57) | `findMoneyRecordKinds` | `deposit.findFirst` |
| [myanflix-backend/src/users/user-money-records.ts:58](../src/users/user-money-records.ts#L58) | `findMoneyRecordKinds` | `withdrawal.findFirst` |
| [myanflix-backend/src/users/user-money-records.ts:61](../src/users/user-money-records.ts#L61) | `findMoneyRecordKinds` | `walletAdjustment.findFirst` |
| [myanflix-backend/src/users/user-money-records.ts:63](../src/users/user-money-records.ts#L63) | `findMoneyRecordKinds` | `userSubscription.findFirst` |
| [myanflix-backend/src/users/user-relationships.service.ts:366](../src/users/user-relationships.service.ts#L366) | `UserRelationshipsService.getNetwork` | `withdrawal.findMany` |
| [myanflix-backend/src/users/user-relationships.service.ts:428](../src/users/user-relationships.service.ts#L428) | `UserRelationshipsService.getNetwork` | `withdrawal.findMany` |
| [myanflix-backend/src/users/user-relationships.service.ts:523](../src/users/user-relationships.service.ts#L523) | `UserRelationshipsService.getNetwork` | `deposit.groupBy` |
| [myanflix-backend/src/users/user-relationships.service.ts:528](../src/users/user-relationships.service.ts#L528) | `UserRelationshipsService.getNetwork` | `deposit.groupBy` |
| [myanflix-backend/src/users/user-relationships.service.ts:533](../src/users/user-relationships.service.ts#L533) | `UserRelationshipsService.getNetwork` | `deposit.findMany` |
| [myanflix-backend/src/users/users.service.ts:165](../src/users/users.service.ts#L165) | `UsersService.create` | `wallet.create` |
| [myanflix-backend/src/users/users.service.ts:267](../src/users/users.service.ts#L267) | `UsersService.getWalletSummaries` | `wallet.findMany` |
| [myanflix-backend/src/users/users.service.ts:269](../src/users/users.service.ts#L269) | `UsersService.getWalletSummaries` | `transaction.groupBy` |
| [myanflix-backend/src/users/users.service.ts:278](../src/users/users.service.ts#L278) | `UsersService.getWalletSummaries` | `userSubscription.findMany` |
| [myanflix-backend/src/users/users.service.ts:597](../src/users/users.service.ts#L597) | `UsersService.deleteOwnAccount` | `SQL SELECT "id" FROM "users" WHERE "id" = ${user.id} FOR UPDATE'` |
| [myanflix-backend/src/users/users.service.ts:599](../src/users/users.service.ts#L599) | `UsersService.deleteOwnAccount` | `wallet.findUnique` |
| [myanflix-backend/src/users/users.service.ts:606](../src/users/users.service.ts#L606) | `UsersService.deleteOwnAccount` | `deposit.findFirst` |
| [myanflix-backend/src/users/users.service.ts:613](../src/users/users.service.ts#L613) | `UsersService.deleteOwnAccount` | `withdrawal.findFirst` |
| [myanflix-backend/src/users/users.service.ts:787](../src/users/users.service.ts#L787) | `UsersService.getWalletSummary` | `wallet.findUnique` |
| [myanflix-backend/src/users/users.service.ts:789](../src/users/users.service.ts#L789) | `UsersService.getWalletSummary` | `transaction.groupBy` |
| [myanflix-backend/src/users/users.service.ts:798](../src/users/users.service.ts#L798) | `UsersService.getWalletSummary` | `userSubscription.findFirst` |
| [myanflix-backend/src/videos/downloads.controller.ts:38](../src/videos/downloads.controller.ts#L38) | `DownloadsController.list` | `offlineDownload.findMany` |
| [myanflix-backend/src/videos/downloads.controller.ts:55](../src/videos/downloads.controller.ts#L55) | `DownloadsController.remove` | `SQL SELECT id FROM users WHERE id = ${user.id} FOR UPDATE'` |
| [myanflix-backend/src/videos/downloads.controller.ts:56](../src/videos/downloads.controller.ts#L56) | `DownloadsController.remove` | `offlineDownload.deleteMany` |
| [myanflix-backend/src/videos/downloads.controller.ts:106](../src/videos/downloads.controller.ts#L106) | `DownloadsController.request` | `SQL SELECT id FROM users WHERE id = ${user.id} FOR UPDATE'` |
| [myanflix-backend/src/videos/downloads.controller.ts:107](../src/videos/downloads.controller.ts#L107) | `DownloadsController.request` | `userSubscription.findFirst` |
| [myanflix-backend/src/videos/downloads.controller.ts:114](../src/videos/downloads.controller.ts#L114) | `DownloadsController.request` | `offlineDownload.findUnique` |
| [myanflix-backend/src/videos/downloads.controller.ts:118](../src/videos/downloads.controller.ts#L118) | `DownloadsController.request` | `offlineDownload.count` |
| [myanflix-backend/src/videos/downloads.controller.ts:123](../src/videos/downloads.controller.ts#L123) | `DownloadsController.request` | `offlineDownload.create` |
| [myanflix-backend/src/videos/downloads.controller.ts:144](../src/videos/downloads.controller.ts#L144) | `DownloadsController.request` | `SQL SELECT id FROM users WHERE id = ${user.id} FOR UPDATE'` |
| [myanflix-backend/src/videos/downloads.controller.ts:145](../src/videos/downloads.controller.ts#L145) | `DownloadsController.request` | `offlineDownload.findUnique` |
| [myanflix-backend/src/videos/videos.service.ts:186](../src/videos/videos.service.ts#L186) | `VideosService.getStreamInfo` | `userSubscription.findFirst` |
| [myanflix-backend/src/wallet/wallet-adjustments.service.ts:95](../src/wallet/wallet-adjustments.service.ts#L95) | `WalletAdjustmentsService.adjust` | `walletAdjustment.findUnique` |
| [myanflix-backend/src/wallet/wallet-adjustments.service.ts:150](../src/wallet/wallet-adjustments.service.ts#L150) | `WalletAdjustmentsService.adjust` | `transaction.create` |
| [myanflix-backend/src/wallet/wallet-adjustments.service.ts:162](../src/wallet/wallet-adjustments.service.ts#L162) | `WalletAdjustmentsService.adjust` | `walletAdjustment.create` |
| [myanflix-backend/src/wallet/wallet-adjustments.service.ts:242](../src/wallet/wallet-adjustments.service.ts#L242) | `WalletAdjustmentsService.adjust` | `walletAdjustment.findUnique` |
| [myanflix-backend/src/wallet/wallet-adjustments.service.ts:282](../src/wallet/wallet-adjustments.service.ts#L282) | `WalletAdjustmentsService.list` | `walletAdjustment.findMany` |
| [myanflix-backend/src/wallet/wallet-adjustments.service.ts:293](../src/wallet/wallet-adjustments.service.ts#L293) | `WalletAdjustmentsService.list` | `walletAdjustment.count` |
| [myanflix-backend/src/wallet/wallet-request.ts:35](../src/wallet/wallet-request.ts#L35) | `runWalletRequest.replay` | `walletRequestReceipt.findUnique` |
| [myanflix-backend/src/wallet/wallet-request.ts:69](../src/wallet/wallet-request.ts#L69) | `runWalletRequest` | `SQL SELECT pg_advisory_xact_lock(hashtextextended(${lock}, 0))'` |
| [myanflix-backend/src/wallet/wallet-request.ts:75](../src/wallet/wallet-request.ts#L75) | `runWalletRequest` | `walletRequestReceipt.create` |
| [myanflix-backend/src/wallet/wallet.service.ts:16](../src/wallet/wallet.service.ts#L16) | `WalletService.getByUserId` | `wallet.findUnique` |
| [myanflix-backend/src/wallet/wallet.service.ts:26](../src/wallet/wallet.service.ts#L26) | `WalletService.getTransactions` | `transaction.findMany` |
| [myanflix-backend/src/wallet/wallet.service.ts:32](../src/wallet/wallet.service.ts#L32) | `WalletService.getTransactions` | `transaction.count` |
| [myanflix-backend/src/wallet/wallet.service.ts:75](../src/wallet/wallet.service.ts#L75) | `WalletService.debitWithinTransaction` | `wallet.updateMany` |
| [myanflix-backend/src/wallet/wallet.service.ts:81](../src/wallet/wallet.service.ts#L81) | `WalletService.debitWithinTransaction` | `wallet.findUnique` |
| [myanflix-backend/src/wallet/wallet.service.ts:87](../src/wallet/wallet.service.ts#L87) | `WalletService.debitWithinTransaction` | `wallet.findUniqueOrThrow` |
| [myanflix-backend/src/wallet/wallet.service.ts:100](../src/wallet/wallet.service.ts#L100) | `WalletService.creditWithinTransaction` | `wallet.findUnique` |
| [myanflix-backend/src/wallet/wallet.service.ts:103](../src/wallet/wallet.service.ts#L103) | `WalletService.creditWithinTransaction` | `wallet.update` |
| [myanflix-backend/src/withdrawal-code/withdrawal-code.service.ts:434](../src/withdrawal-code/withdrawal-code.service.ts#L434) | `WithdrawalCodeService.check` | `SQL SELECT "id" FROM "users" WHERE "id" = ${userId} FOR UPDATE'` |
| [myanflix-backend/src/withdrawals/withdrawals.service.ts:244](../src/withdrawals/withdrawals.service.ts#L244) | `WithdrawalsService.rereadAdminRow` | `withdrawal.findUniqueOrThrow` |
| [myanflix-backend/src/withdrawals/withdrawals.service.ts:444](../src/withdrawals/withdrawals.service.ts#L444) | `WithdrawalsService.create` | `transaction.create` |
| [myanflix-backend/src/withdrawals/withdrawals.service.ts:572](../src/withdrawals/withdrawals.service.ts#L572) | `WithdrawalsService.findAllAdmin` | `withdrawal.findMany` |
| [myanflix-backend/src/withdrawals/withdrawals.service.ts:583](../src/withdrawals/withdrawals.service.ts#L583) | `WithdrawalsService.findAllAdmin` | `withdrawal.count` |
| [myanflix-backend/src/withdrawals/withdrawals.service.ts:623](../src/withdrawals/withdrawals.service.ts#L623) | `WithdrawalsService.getAdminStats` | `withdrawal.groupBy` |
| [myanflix-backend/src/withdrawals/withdrawals.service.ts:636](../src/withdrawals/withdrawals.service.ts#L636) | `WithdrawalsService.getAdminStats` | `withdrawal.count` |
| [myanflix-backend/src/withdrawals/withdrawals.service.ts:689](../src/withdrawals/withdrawals.service.ts#L689) | `WithdrawalsService.findOpenAdmin` | `SQL SELECT id FROM withdrawals WHERE ${predicate} ORDER BY "createdAt" DESC LIMIT ${limit} OFFSET ${(page - 1) * limit}', )` |
| [myanflix-backend/src/withdrawals/withdrawals.service.ts:694](../src/withdrawals/withdrawals.service.ts#L694) | `WithdrawalsService.findOpenAdmin` | `SQL SELECT count(*)::int AS n FROM withdrawals WHERE ${predicate}', )` |
| [myanflix-backend/src/withdrawals/withdrawals.service.ts:702](../src/withdrawals/withdrawals.service.ts#L702) | `WithdrawalsService.findOpenAdmin` | `withdrawal.findMany` |
| [myanflix-backend/src/withdrawals/withdrawals.service.ts:734](../src/withdrawals/withdrawals.service.ts#L734) | `WithdrawalsService.findAll` | `withdrawal.findMany` |
| [myanflix-backend/src/withdrawals/withdrawals.service.ts:740](../src/withdrawals/withdrawals.service.ts#L740) | `WithdrawalsService.findAll` | `withdrawal.count` |
| [myanflix-backend/src/withdrawals/withdrawals.service.ts:769](../src/withdrawals/withdrawals.service.ts#L769) | `WithdrawalsService.approveWithin` | `withdrawal.updateMany` |
| [myanflix-backend/src/withdrawals/withdrawals.service.ts:780](../src/withdrawals/withdrawals.service.ts#L780) | `WithdrawalsService.approveWithin` | `transaction.update` |
| [myanflix-backend/src/withdrawals/withdrawals.service.ts:791](../src/withdrawals/withdrawals.service.ts#L791) | `WithdrawalsService.approveWithin` | `transaction.create` |
| [myanflix-backend/src/withdrawals/withdrawals.service.ts:816](../src/withdrawals/withdrawals.service.ts#L816) | `WithdrawalsService.approveWithin` | `withdrawal.findUniqueOrThrow` |
| [myanflix-backend/src/withdrawals/withdrawals.service.ts:823](../src/withdrawals/withdrawals.service.ts#L823) | `WithdrawalsService.approveWithin` | `wallet.findUniqueOrThrow` |
| [myanflix-backend/src/withdrawals/withdrawals.service.ts:854](../src/withdrawals/withdrawals.service.ts#L854) | `WithdrawalsService.approveVerifiedPayoutWithin` | `withdrawal.findUnique` |
| [myanflix-backend/src/withdrawals/withdrawals.service.ts:864](../src/withdrawals/withdrawals.service.ts#L864) | `WithdrawalsService.approveVerifiedPayoutWithin` | `withdrawalPayoutPreparation.findUnique` |
| [myanflix-backend/src/withdrawals/withdrawals.service.ts:925](../src/withdrawals/withdrawals.service.ts#L925) | `WithdrawalsService.verifyManualSettlement` | `withdrawalPayoutPreparation.findUnique` |
| [myanflix-backend/src/withdrawals/withdrawals.service.ts:939](../src/withdrawals/withdrawals.service.ts#L939) | `WithdrawalsService.approve` | `withdrawal.findUnique` |
| [myanflix-backend/src/withdrawals/withdrawals.service.ts:1010](../src/withdrawals/withdrawals.service.ts#L1010) | `WithdrawalsService.reject` | `withdrawal.findUnique` |
| [myanflix-backend/src/withdrawals/withdrawals.service.ts:1020](../src/withdrawals/withdrawals.service.ts#L1020) | `WithdrawalsService.reject` | `withdrawal.updateMany` |
| [myanflix-backend/src/withdrawals/withdrawals.service.ts:1043](../src/withdrawals/withdrawals.service.ts#L1043) | `WithdrawalsService.reject` | `transaction.update` |
| [myanflix-backend/src/withdrawals/withdrawals.service.ts:1047](../src/withdrawals/withdrawals.service.ts#L1047) | `WithdrawalsService.reject` | `transaction.create` |
| [myanflix-backend/src/withdrawals/withdrawals.service.ts:1070](../src/withdrawals/withdrawals.service.ts#L1070) | `WithdrawalsService.reject` | `withdrawal.findUniqueOrThrow` |
| [myanflix-backend/src/withdrawals/withdrawals.service.ts:1170](../src/withdrawals/withdrawals.service.ts#L1170) | `WithdrawalsService.claimReceiptTransferAccount` | `withdrawalPayoutPreparation.findUnique` |
| [myanflix-backend/src/withdrawals/withdrawals.service.ts:1195](../src/withdrawals/withdrawals.service.ts#L1195) | `WithdrawalsService.claimReceiptTransferAccount` | `withdrawal.updateMany` |
| [myanflix-backend/src/withdrawals/withdrawals.service.ts:1222](../src/withdrawals/withdrawals.service.ts#L1222) | `WithdrawalsService.saveTransferAccount` | `withdrawal.findUnique` |
| [myanflix-backend/src/withdrawals/withdrawals.service.ts:1247](../src/withdrawals/withdrawals.service.ts#L1247) | `WithdrawalsService.saveTransferAccount` | `withdrawal.update` |
| [myanflix-backend/src/withdrawals/withdrawals.service.ts:1314](../src/withdrawals/withdrawals.service.ts#L1314) | `WithdrawalsService.saveTransferAccount` | `bankTransaction.findUnique` |
| [myanflix-backend/src/withdrawals/withdrawals.service.ts:1448](../src/withdrawals/withdrawals.service.ts#L1448) | `WithdrawalsService.reviewVerification` | `withdrawal.findUnique` |
| [myanflix-backend/src/withdrawals/withdrawals.service.ts:1489](../src/withdrawals/withdrawals.service.ts#L1489) | `WithdrawalsService.reviewVerification` | `withdrawal.update` |
| [myanflix-backend/src/withdrawals/withdrawals.service.ts:1566](../src/withdrawals/withdrawals.service.ts#L1566) | `WithdrawalsService.findOneAdmin` | `withdrawal.findUnique` |
| [myanflix-backend/src/withdrawals/withdrawals.service.ts:1580](../src/withdrawals/withdrawals.service.ts#L1580) | `WithdrawalsService.getBankScreenshot` | `withdrawal.findUnique` |

## Client mutation calls (227)

| Verb | Path expression | Source | Handler |
|---|---|---|---|
| `POST` | `/ads/session` | [myanflix-website/services/api/adService.ts:84](../../myanflix-website/services/api/adService.ts#L84) | `getSession` |
| `POST` | `/ads/midroll` | [myanflix-website/services/api/adService.ts:104](../../myanflix-website/services/api/adService.ts#L104) | `getMidroll` |
| `POST` | `/ads/playbacks/${encodeURIComponent(playbackId)}/events` | [myanflix-website/services/api/adService.ts:120](../../myanflix-website/services/api/adService.ts#L120) | `sendPlaybackEvent` |
| `POST` | `${API_BASE_URL}/auth/refresh` | [myanflix-website/services/api/apiClient.ts:232](../../myanflix-website/services/api/apiClient.ts#L232) | `performRefresh` |
| `POST` | `path` | [myanflix-website/services/api/apiClient.ts:362](../../myanflix-website/services/api/apiClient.ts#L362) | `post` |
| `POST` | `path` | [myanflix-website/services/api/apiClient.ts:370](../../myanflix-website/services/api/apiClient.ts#L370) | `postMultipart` |
| `PUT` | `path` | [myanflix-website/services/api/apiClient.ts:372](../../myanflix-website/services/api/apiClient.ts#L372) | `put` |
| `PATCH` | `path` | [myanflix-website/services/api/apiClient.ts:374](../../myanflix-website/services/api/apiClient.ts#L374) | `patch` |
| `DELETE` | `path` | [myanflix-website/services/api/apiClient.ts:376](../../myanflix-website/services/api/apiClient.ts#L376) | `delete` |
| `POST` | `/auth/phone/check` | [myanflix-website/services/api/authService.ts:59](../../myanflix-website/services/api/authService.ts#L59) | `checkPhoneExists` |
| `POST` | `/auth/phone/verify-password` | [myanflix-website/services/api/authService.ts:67](../../myanflix-website/services/api/authService.ts#L67) | `verifyPhonePassword` |
| `POST` | `/auth/otp/request` | [myanflix-website/services/api/authService.ts:86](../../myanflix-website/services/api/authService.ts#L86) | `requestOtp` |
| `POST` | `/auth/otp/verify` | [myanflix-website/services/api/authService.ts:94](../../myanflix-website/services/api/authService.ts#L94) | `verifyOtp` |
| `POST` | `/auth/password/reset` | [myanflix-website/services/api/authService.ts:108](../../myanflix-website/services/api/authService.ts#L108) | `resetPassword` |
| `POST` | `/auth/google` | [myanflix-website/services/api/authService.ts:117](../../myanflix-website/services/api/authService.ts#L117) | `loginWithGoogle` |
| `POST` | `/auth/logout` | [myanflix-website/services/api/authService.ts:121](../../myanflix-website/services/api/authService.ts#L121) | `logout` |
| `PATCH` | `/books/${bookId}/editions/${editionId}/reading-progress` | [myanflix-website/services/api/bookService.ts:128](../../myanflix-website/services/api/bookService.ts#L128) | `updateReadingProgress` |
| `POST` | `/comments` | [myanflix-website/services/api/commentService.ts:38](../../myanflix-website/services/api/commentService.ts#L38) | `create` |
| `POST` | `/downloads/" + encodeURIComponent(movieId)` | [myanflix-website/services/api/downloadService.ts:26](../../myanflix-website/services/api/downloadService.ts#L26) | `prepare` |
| `DELETE` | `/downloads/" + encodeURIComponent(movieId) + "/" + encodeURIComponent(deviceId)` | [myanflix-website/services/api/downloadService.ts:31](../../myanflix-website/services/api/downloadService.ts#L31) | `release` |
| `POST` | `/feedback` | [myanflix-website/services/api/feedbackService.ts:14](../../myanflix-website/services/api/feedbackService.ts#L14) | `submit` |
| `PATCH` | `/videos/${movieId}/watch-progress` | [myanflix-website/services/api/historyService.ts:39](../../myanflix-website/services/api/historyService.ts#L39) | `updateProgress` |
| `PATCH` | `${API_BASE_URL}/videos/${encodeURIComponent(movieId)}/watch-progress` | [myanflix-website/services/api/historyService.ts:59](../../myanflix-website/services/api/historyService.ts#L59) | `sendProgressOnExit` |
| `POST` | `/lottery/draws/${drawNo}/availability` | [myanflix-website/services/api/lotteryService.ts:102](../../myanflix-website/services/api/lotteryService.ts#L102) | `getThaiAvailability` |
| `POST` | `/lottery/purchases` | [myanflix-website/services/api/lotteryService.ts:107](../../myanflix-website/services/api/lotteryService.ts#L107) | `buyThaiTickets` |
| `POST` | `${luckyPath}/${encodeURIComponent(id)}/purchases` | [myanflix-website/services/api/lotteryService.ts:123](../../myanflix-website/services/api/lotteryService.ts#L123) | `buyLuckyTickets` |
| `PATCH` | `/notifications/${id}/read` | [myanflix-website/services/api/notificationService.ts:87](../../myanflix-website/services/api/notificationService.ts#L87) | `markAsRead` |
| `PATCH` | `/notifications/read-all` | [myanflix-website/services/api/notificationService.ts:92](../../myanflix-website/services/api/notificationService.ts#L92) | `markAllAsRead` |
| `POST` | `/deposits` | [myanflix-website/services/api/paymentService.ts:80](../../myanflix-website/services/api/paymentService.ts#L80) | `requestDeposit` |
| `POST` | `/withdrawals` | [myanflix-website/services/api/paymentService.ts:116](../../myanflix-website/services/api/paymentService.ts#L116) | `requestWithdrawal` |
| `DELETE` | `/users/me/avatar` | [myanflix-website/services/api/profileService.ts:74](../../myanflix-website/services/api/profileService.ts#L74) | `removeAvatar` |
| `PATCH` | `/users/me` | [myanflix-website/services/api/profileService.ts:84](../../myanflix-website/services/api/profileService.ts#L84) | `updateProfile` |
| `PATCH` | `/users/me/password` | [myanflix-website/services/api/profileService.ts:95](../../myanflix-website/services/api/profileService.ts#L95) | `changePassword` |
| `DELETE` | `/users/me` | [myanflix-website/services/api/profileService.ts:120](../../myanflix-website/services/api/profileService.ts#L120) | `deleteAccount` |
| `POST` | `/subscriptions/subscribe` | [myanflix-website/services/api/subscriptionService.ts:16](../../myanflix-website/services/api/subscriptionService.ts#L16) | `subscribe` |
| `POST` | `BASE` | [myanflix-website/services/api/withdrawalCodeService.ts:46](../../myanflix-website/services/api/withdrawalCodeService.ts#L46) | `create` |
| `POST` | `${BASE}/verify` | [myanflix-website/services/api/withdrawalCodeService.ts:51](../../myanflix-website/services/api/withdrawalCodeService.ts#L51) | `verify` |
| `PUT` | `BASE` | [myanflix-website/services/api/withdrawalCodeService.ts:55](../../myanflix-website/services/api/withdrawalCodeService.ts#L55) | `change` |
| `POST` | `${BASE}/reset/request` | [myanflix-website/services/api/withdrawalCodeService.ts:60](../../myanflix-website/services/api/withdrawalCodeService.ts#L60) | `requestReset` |
| `POST` | `${BASE}/reset/verify` | [myanflix-website/services/api/withdrawalCodeService.ts:65](../../myanflix-website/services/api/withdrawalCodeService.ts#L65) | `verifyReset` |
| `POST` | `${BASE}/reset/confirm` | [myanflix-website/services/api/withdrawalCodeService.ts:70](../../myanflix-website/services/api/withdrawalCodeService.ts#L70) | `confirmReset` |
| `POST` | `/ads/session` | [myanflix-mobile/src/api/ads.api.ts:54](../../myanflix-mobile/src/api/ads.api.ts#L54) | `getSession` |
| `POST` | `/ads/midroll` | [myanflix-mobile/src/api/ads.api.ts:71](../../myanflix-mobile/src/api/ads.api.ts#L71) | `getMidroll` |
| `POST` | `/ads/playbacks/${encodeURIComponent(playbackId)}/events` | [myanflix-mobile/src/api/ads.api.ts:88](../../myanflix-mobile/src/api/ads.api.ts#L88) | `sendPlaybackEvent` |
| `POST` | `/auth/phone/check` | [myanflix-mobile/src/api/auth.api.ts:47](../../myanflix-mobile/src/api/auth.api.ts#L47) | `checkPhoneExists` |
| `POST` | `/auth/phone/verify-password` | [myanflix-mobile/src/api/auth.api.ts:58](../../myanflix-mobile/src/api/auth.api.ts#L58) | `verifyPhonePassword` |
| `POST` | `/auth/otp/request` | [myanflix-mobile/src/api/auth.api.ts:85](../../myanflix-mobile/src/api/auth.api.ts#L85) | `requestOtp` |
| `POST` | `/auth/otp/verify` | [myanflix-mobile/src/api/auth.api.ts:100](../../myanflix-mobile/src/api/auth.api.ts#L100) | `verifyOtp` |
| `POST` | `/auth/password/reset` | [myanflix-mobile/src/api/auth.api.ts:115](../../myanflix-mobile/src/api/auth.api.ts#L115) | `resetPassword` |
| `POST` | `/auth/logout` | [myanflix-mobile/src/api/auth.api.ts:131](../../myanflix-mobile/src/api/auth.api.ts#L131) | `logout` |
| `PATCH` | `/books/${bookId}/editions/${editionId}/reading-progress` | [myanflix-mobile/src/api/books.api.ts:77](../../myanflix-mobile/src/api/books.api.ts#L77) | `updateReadingProgress` |
| `POST` | `${API_BASE_URL}/auth/refresh` | [myanflix-mobile/src/api/client.ts:151](../../myanflix-mobile/src/api/client.ts#L151) | `refreshAccessToken` |
| `POST` | `path` | [myanflix-mobile/src/api/client.ts:276](../../myanflix-mobile/src/api/client.ts#L276) | `post` |
| `POST` | `path` | [myanflix-mobile/src/api/client.ts:293](../../myanflix-mobile/src/api/client.ts#L293) | `postMultipart` |
| `PUT` | `path` | [myanflix-mobile/src/api/client.ts:295](../../myanflix-mobile/src/api/client.ts#L295) | `put` |
| `PATCH` | `path` | [myanflix-mobile/src/api/client.ts:297](../../myanflix-mobile/src/api/client.ts#L297) | `patch` |
| `DELETE` | `path` | [myanflix-mobile/src/api/client.ts:298](../../myanflix-mobile/src/api/client.ts#L298) | `delete` |
| `POST` | `/comments` | [myanflix-mobile/src/api/comments.api.ts:32](../../myanflix-mobile/src/api/comments.api.ts#L32) | `createComment` |
| `POST` | `/deposits` | [myanflix-mobile/src/api/deposits.api.ts:13](../../myanflix-mobile/src/api/deposits.api.ts#L13) | `createDeposit` |
| `POST` | `/feedback` | [myanflix-mobile/src/api/feedback.api.ts:11](../../myanflix-mobile/src/api/feedback.api.ts#L11) | `submitFeedback` |
| `POST` | `/lottery/draws/${drawNo}/availability` | [myanflix-mobile/src/api/lottery.api.ts:54](../../myanflix-mobile/src/api/lottery.api.ts#L54) | `getAvailability` |
| `POST` | `/lottery/purchases` | [myanflix-mobile/src/api/lottery.api.ts:65](../../myanflix-mobile/src/api/lottery.api.ts#L65) | `createPurchase` |
| `POST` | `/lottery/activity` | [myanflix-mobile/src/api/lottery.api.ts:99](../../myanflix-mobile/src/api/lottery.api.ts#L99) | `pingActivity` |
| `POST` | `/lottery/claims` | [myanflix-mobile/src/api/lottery.api.ts:138](../../myanflix-mobile/src/api/lottery.api.ts#L138) | `requestClaim` |
| `PATCH` | `/notifications/${id}/read` | [myanflix-mobile/src/api/notifications.api.ts:18](../../myanflix-mobile/src/api/notifications.api.ts#L18) | `markAsRead` |
| `PATCH` | `/notifications/read-all` | [myanflix-mobile/src/api/notifications.api.ts:22](../../myanflix-mobile/src/api/notifications.api.ts#L22) | `markAllAsRead` |
| `POST` | `/subscriptions/subscribe` | [myanflix-mobile/src/api/subscriptions.api.ts:16](../../myanflix-mobile/src/api/subscriptions.api.ts#L16) | `subscribe` |
| `PATCH` | `/users/me` | [myanflix-mobile/src/api/users.api.ts:19](../../myanflix-mobile/src/api/users.api.ts#L19) | `updateMe` |
| `DELETE` | `/users/me/avatar` | [myanflix-mobile/src/api/users.api.ts:37](../../myanflix-mobile/src/api/users.api.ts#L37) | `removeAvatar` |
| `PATCH` | `/users/me/password` | [myanflix-mobile/src/api/users.api.ts:41](../../myanflix-mobile/src/api/users.api.ts#L41) | `changePassword` |
| `DELETE` | `/users/me` | [myanflix-mobile/src/api/users.api.ts:52](../../myanflix-mobile/src/api/users.api.ts#L52) | `deleteMe` |
| `PATCH` | `/videos/${movieId}/watch-progress` | [myanflix-mobile/src/api/videos.api.ts:31](../../myanflix-mobile/src/api/videos.api.ts#L31) | `updateWatchProgress` |
| `POST` | `BASE` | [myanflix-mobile/src/api/withdrawal-code.api.ts:24](../../myanflix-mobile/src/api/withdrawal-code.api.ts#L24) | `create` |
| `POST` | `${BASE}/verify` | [myanflix-mobile/src/api/withdrawal-code.api.ts:29](../../myanflix-mobile/src/api/withdrawal-code.api.ts#L29) | `verify` |
| `PUT` | `BASE` | [myanflix-mobile/src/api/withdrawal-code.api.ts:33](../../myanflix-mobile/src/api/withdrawal-code.api.ts#L33) | `change` |
| `POST` | `${BASE}/reset/request` | [myanflix-mobile/src/api/withdrawal-code.api.ts:38](../../myanflix-mobile/src/api/withdrawal-code.api.ts#L38) | `requestReset` |
| `POST` | `${BASE}/reset/verify` | [myanflix-mobile/src/api/withdrawal-code.api.ts:43](../../myanflix-mobile/src/api/withdrawal-code.api.ts#L43) | `verifyReset` |
| `POST` | `${BASE}/reset/confirm` | [myanflix-mobile/src/api/withdrawal-code.api.ts:47](../../myanflix-mobile/src/api/withdrawal-code.api.ts#L47) | `confirmReset` |
| `POST` | `/withdrawals` | [myanflix-mobile/src/api/withdrawals.api.ts:24](../../myanflix-mobile/src/api/withdrawals.api.ts#L24) | `createWithdrawal` |
| `DELETE` | `/downloads/" + item.movieId + "/" + (await deviceId())` | [myanflix-mobile/src/downloads/downloads.ts:203](../../myanflix-mobile/src/downloads/downloads.ts#L203) | `releaseSlot` |
| `POST` | `/downloads/" + item.movieId` | [myanflix-mobile/src/downloads/downloads.ts:221](../../myanflix-mobile/src/downloads/downloads.ts#L221) | `processItem.request` |
| `POST` | `path + "/" + id + "/purchases` | [myanflix-mobile/src/lucky-draw/api.ts:45](../../myanflix-mobile/src/lucky-draw/api.ts#L45) | `buy` |
| `PUT` | `url` | [myanflix-admin/lib/upload/minio-put.ts:29](../../myanflix-admin/lib/upload/minio-put.ts#L29) | `putToMinio` |
| `POST` | `/actors` | [myanflix-admin/services/api/actorService.ts:23](../../myanflix-admin/services/api/actorService.ts#L23) | `createActor` |
| `PUT` | `/actors/${id}` | [myanflix-admin/services/api/actorService.ts:31](../../myanflix-admin/services/api/actorService.ts#L31) | `updateActor` |
| `DELETE` | `/actors/${id}` | [myanflix-admin/services/api/actorService.ts:35](../../myanflix-admin/services/api/actorService.ts#L35) | `deleteActor` |
| `POST` | `/ads/admin` | [myanflix-admin/services/api/adService.ts:50](../../myanflix-admin/services/api/adService.ts#L50) | `createAd` |
| `PATCH` | `/ads/admin/${id}` | [myanflix-admin/services/api/adService.ts:59](../../myanflix-admin/services/api/adService.ts#L59) | `updateAd` |
| `DELETE` | `/ads/admin/${id}` | [myanflix-admin/services/api/adService.ts:64](../../myanflix-admin/services/api/adService.ts#L64) | `deleteAd` |
| `POST` | `/ads/admin/${id}/video/attach` | [myanflix-admin/services/api/adService.ts:75](../../myanflix-admin/services/api/adService.ts#L75) | `attachVideo` |
| `POST` | `/ads/admin/${id}/image` | [myanflix-admin/services/api/adService.ts:87](../../myanflix-admin/services/api/adService.ts#L87) | `uploadImage` |
| `PUT` | `/ads/admin/settings` | [myanflix-admin/services/api/adService.ts:102](../../myanflix-admin/services/api/adService.ts#L102) | `updateSettings` |
| `POST` | `buildUrl("/auth/refresh")` | [myanflix-admin/services/api/apiClient.ts:188](../../myanflix-admin/services/api/apiClient.ts#L188) | `refreshAccessToken` |
| `POST` | `path` | [myanflix-admin/services/api/apiClient.ts:390](../../myanflix-admin/services/api/apiClient.ts#L390) | `post` |
| `PUT` | `path` | [myanflix-admin/services/api/apiClient.ts:392](../../myanflix-admin/services/api/apiClient.ts#L392) | `put` |
| `PATCH` | `path` | [myanflix-admin/services/api/apiClient.ts:394](../../myanflix-admin/services/api/apiClient.ts#L394) | `patch` |
| `DELETE` | `path` | [myanflix-admin/services/api/apiClient.ts:396](../../myanflix-admin/services/api/apiClient.ts#L396) | `delete` |
| `POST` | `/auth/login` | [myanflix-admin/services/api/authService.ts:19](../../myanflix-admin/services/api/authService.ts#L19) | `login` |
| `POST` | `/auth/logout` | [myanflix-admin/services/api/authService.ts:23](../../myanflix-admin/services/api/authService.ts#L23) | `logout` |
| `DELETE` | `/bank-events/binding` | [myanflix-admin/services/api/bankEventsService.ts:16](../../myanflix-admin/services/api/bankEventsService.ts#L16) | `resetBinding` |
| `POST` | `/book-authors` | [myanflix-admin/services/api/bookAuthorService.ts:19](../../myanflix-admin/services/api/bookAuthorService.ts#L19) | `createAuthor` |
| `PUT` | `/book-authors/${id}` | [myanflix-admin/services/api/bookAuthorService.ts:27](../../myanflix-admin/services/api/bookAuthorService.ts#L27) | `updateAuthor` |
| `DELETE` | `/book-authors/${id}` | [myanflix-admin/services/api/bookAuthorService.ts:32](../../myanflix-admin/services/api/bookAuthorService.ts#L32) | `deleteAuthor` |
| `POST` | `/book-categories` | [myanflix-admin/services/api/bookCategoryService.ts:20](../../myanflix-admin/services/api/bookCategoryService.ts#L20) | `createCategory` |
| `PUT` | `/book-categories/${id}` | [myanflix-admin/services/api/bookCategoryService.ts:28](../../myanflix-admin/services/api/bookCategoryService.ts#L28) | `updateCategory` |
| `DELETE` | `/book-categories/${id}` | [myanflix-admin/services/api/bookCategoryService.ts:34](../../myanflix-admin/services/api/bookCategoryService.ts#L34) | `deleteCategory` |
| `POST` | `/books` | [myanflix-admin/services/api/bookService.ts:48](../../myanflix-admin/services/api/bookService.ts#L48) | `createBook` |
| `PUT` | `/books/${id}` | [myanflix-admin/services/api/bookService.ts:57](../../myanflix-admin/services/api/bookService.ts#L57) | `updateBook` |
| `DELETE` | `/books/${id}` | [myanflix-admin/services/api/bookService.ts:61](../../myanflix-admin/services/api/bookService.ts#L61) | `deleteBook` |
| `POST` | `/books/${bookId}/editions` | [myanflix-admin/services/api/bookService.ts:68](../../myanflix-admin/services/api/bookService.ts#L68) | `addEdition` |
| `PUT` | `/books/${bookId}/editions/${editionId}` | [myanflix-admin/services/api/bookService.ts:85](../../myanflix-admin/services/api/bookService.ts#L85) | `updateEdition` |
| `DELETE` | `/books/${bookId}/editions/${editionId}` | [myanflix-admin/services/api/bookService.ts:94](../../myanflix-admin/services/api/bookService.ts#L94) | `deleteEdition` |
| `POST` | `/books/${bookId}/editions/${editionId}/chapters/${chapterId}/process` | [myanflix-admin/services/api/bookService.ts:110](../../myanflix-admin/services/api/bookService.ts#L110) | `processChapter` |
| `POST` | `/books/${bookId}/editions/${editionId}/chapters` | [myanflix-admin/services/api/bookService.ts:176](../../myanflix-admin/services/api/bookService.ts#L176) | `createChapter` |
| `PUT` | `/books/${bookId}/editions/${editionId}/chapters/${chapterId}` | [myanflix-admin/services/api/bookService.ts:196](../../myanflix-admin/services/api/bookService.ts#L196) | `updateChapter` |
| `DELETE` | `/books/${bookId}/editions/${editionId}/chapters/${chapterId}` | [myanflix-admin/services/api/bookService.ts:204](../../myanflix-admin/services/api/bookService.ts#L204) | `deleteChapter` |
| `PATCH` | `/books/${bookId}/editions/${editionId}/chapters/reorder` | [myanflix-admin/services/api/bookService.ts:211](../../myanflix-admin/services/api/bookService.ts#L211) | `reorderChapters` |
| `POST` | `/books/${bookId}/editions/${editionId}/parts` | [myanflix-admin/services/api/bookService.ts:232](../../myanflix-admin/services/api/bookService.ts#L232) | `createPart` |
| `PUT` | `/books/${bookId}/editions/${editionId}/parts/${partId}` | [myanflix-admin/services/api/bookService.ts:246](../../myanflix-admin/services/api/bookService.ts#L246) | `updatePart` |
| `DELETE` | `/books/${bookId}/editions/${editionId}/parts/${partId}` | [myanflix-admin/services/api/bookService.ts:255](../../myanflix-admin/services/api/bookService.ts#L255) | `deletePart` |
| `PATCH` | `/books/${bookId}/editions/${editionId}/parts/reorder` | [myanflix-admin/services/api/bookService.ts:262](../../myanflix-admin/services/api/bookService.ts#L262) | `reorderParts` |
| `POST` | `/books/${bookId}/editions/${editionId}/chapters/${chapterId}/sections` | [myanflix-admin/services/api/bookService.ts:297](../../myanflix-admin/services/api/bookService.ts#L297) | `createSection` |
| `PUT` | `/books/${bookId}/editions/${editionId}/chapters/${chapterId}/sections/${sectionId}` | [myanflix-admin/services/api/bookService.ts:316](../../myanflix-admin/services/api/bookService.ts#L316) | `updateSection` |
| `DELETE` | `/books/${bookId}/editions/${editionId}/chapters/${chapterId}/sections/${sectionId}` | [myanflix-admin/services/api/bookService.ts:329](../../myanflix-admin/services/api/bookService.ts#L329) | `deleteSection` |
| `PATCH` | `/books/${bookId}/editions/${editionId}/chapters/${chapterId}/sections/reorder` | [myanflix-admin/services/api/bookService.ts:341](../../myanflix-admin/services/api/bookService.ts#L341) | `reorderSections` |
| `POST` | `/deposits/manual` | [myanflix-admin/services/api/depositService.ts:185](../../myanflix-admin/services/api/depositService.ts#L185) | `createManualDeposit` |
| `PATCH` | `/deposits/${id}/approve` | [myanflix-admin/services/api/depositService.ts:203](../../myanflix-admin/services/api/depositService.ts#L203) | `approve` |
| `PATCH` | `/deposits/${id}/verification` | [myanflix-admin/services/api/depositService.ts:213](../../myanflix-admin/services/api/depositService.ts#L213) | `reviewVerification` |
| `PATCH` | `/deposits/${id}/reject` | [myanflix-admin/services/api/depositService.ts:228](../../myanflix-admin/services/api/depositService.ts#L228) | `reject` |
| `PATCH` | `/deposits/${id}/receiving-account` | [myanflix-admin/services/api/depositService.ts:252](../../myanflix-admin/services/api/depositService.ts#L252) | `updateReceivingAccount` |
| `PATCH` | `/finance-settings` | [myanflix-admin/services/api/financeSettingsService.ts:10](../../myanflix-admin/services/api/financeSettingsService.ts#L10) | `update` |
| `POST` | `/home/promos` | [myanflix-admin/services/api/homePromoService.ts:28](../../myanflix-admin/services/api/homePromoService.ts#L28) | `createPromo` |
| `PATCH` | `/home/promos/${id}` | [myanflix-admin/services/api/homePromoService.ts:33](../../myanflix-admin/services/api/homePromoService.ts#L33) | `updatePromo` |
| `DELETE` | `/home/promos/${id}` | [myanflix-admin/services/api/homePromoService.ts:37](../../myanflix-admin/services/api/homePromoService.ts#L37) | `deletePromo` |
| `PATCH` | `/home/promos/reorder` | [myanflix-admin/services/api/homePromoService.ts:42](../../myanflix-admin/services/api/homePromoService.ts#L42) | `reorderPromos` |
| `PUT` | `/home/settings` | [myanflix-admin/services/api/homePromoService.ts:50](../../myanflix-admin/services/api/homePromoService.ts#L50) | `updateSettings` |
| `POST` | `/levels` | [myanflix-admin/services/api/levelService.ts:34](../../myanflix-admin/services/api/levelService.ts#L34) | `createLevel` |
| `PUT` | `/levels/${id}` | [myanflix-admin/services/api/levelService.ts:38](../../myanflix-admin/services/api/levelService.ts#L38) | `updateLevel` |
| `DELETE` | `/levels/${id}` | [myanflix-admin/services/api/levelService.ts:42](../../myanflix-admin/services/api/levelService.ts#L42) | `deleteLevel` |
| `PUT` | `/levels/reorder` | [myanflix-admin/services/api/levelService.ts:48](../../myanflix-admin/services/api/levelService.ts#L48) | `reorderLevels` |
| `PATCH` | `/lottery/admin/dreams/${id}` | [myanflix-admin/services/api/lotteryService.ts:80](../../myanflix-admin/services/api/lotteryService.ts#L80) | `updateDream` |
| `POST` | `/lottery/admin/dreams/import` | [myanflix-admin/services/api/lotteryService.ts:91](../../myanflix-admin/services/api/lotteryService.ts#L91) | `importDreams` |
| `PATCH` | `/lottery/admin/settings` | [myanflix-admin/services/api/lotteryService.ts:117](../../myanflix-admin/services/api/lotteryService.ts#L117) | `updateSettings` |
| `POST` | `/lottery/admin/draws` | [myanflix-admin/services/api/lotteryService.ts:131](../../myanflix-admin/services/api/lotteryService.ts#L131) | `createDraw` |
| `PATCH` | `/lottery/admin/draws/${id}` | [myanflix-admin/services/api/lotteryService.ts:140](../../myanflix-admin/services/api/lotteryService.ts#L140) | `updateDraw` |
| `POST` | `/lottery/admin/draws/${id}/open` | [myanflix-admin/services/api/lotteryService.ts:148](../../myanflix-admin/services/api/lotteryService.ts#L148) | `openDraw` |
| `POST` | `/lottery/admin/draws/${id}/pause` | [myanflix-admin/services/api/lotteryService.ts:153](../../myanflix-admin/services/api/lotteryService.ts#L153) | `pauseDraw` |
| `POST` | `/lottery/admin/draws/${id}/close` | [myanflix-admin/services/api/lotteryService.ts:158](../../myanflix-admin/services/api/lotteryService.ts#L158) | `closeDraw` |
| `POST` | `/lottery/admin/draws/${id}/reopen` | [myanflix-admin/services/api/lotteryService.ts:168](../../myanflix-admin/services/api/lotteryService.ts#L168) | `reopenDraw` |
| `PUT` | `/lottery/admin/draws/${id}/off-sale` | [myanflix-admin/services/api/lotteryService.ts:175](../../myanflix-admin/services/api/lotteryService.ts#L175) | `setOffSaleNumbers` |
| `POST` | `/lottery/admin/draws/${id}/results/fetch` | [myanflix-admin/services/api/lotteryService.ts:200](../../myanflix-admin/services/api/lotteryService.ts#L200) | `fetchDrawResults` |
| `PUT` | `/lottery/admin/draws/${id}/results` | [myanflix-admin/services/api/lotteryService.ts:207](../../myanflix-admin/services/api/lotteryService.ts#L207) | `enterDrawResults` |
| `POST` | `/lottery/admin/draws/${id}/publish` | [myanflix-admin/services/api/lotteryService.ts:228](../../myanflix-admin/services/api/lotteryService.ts#L228) | `publishDraw` |
| `POST` | `/lottery/admin/claims/${id}/confirm` | [myanflix-admin/services/api/lotteryService.ts:284](../../myanflix-admin/services/api/lotteryService.ts#L284) | `confirmClaim` |
| `POST` | `/lottery/admin/claims/${id}/reject` | [myanflix-admin/services/api/lotteryService.ts:289](../../myanflix-admin/services/api/lotteryService.ts#L289) | `rejectClaim` |
| `POST` | `/lottery/admin/claims/${id}/reopen` | [myanflix-admin/services/api/lotteryService.ts:294](../../myanflix-admin/services/api/lotteryService.ts#L294) | `reopenClaim` |
| `POST` | `path` | [myanflix-admin/services/api/luckyDrawService.ts:50](../../myanflix-admin/services/api/luckyDrawService.ts#L50) | `create` |
| `POST` | `path + "/" + id + "/winner` | [myanflix-admin/services/api/luckyDrawService.ts:61](../../myanflix-admin/services/api/luckyDrawService.ts#L61) | `winner` |
| `POST` | `/categories` | [myanflix-admin/services/api/movieService.ts:60](../../myanflix-admin/services/api/movieService.ts#L60) | `createCategory` |
| `PUT` | `/categories/${id}` | [myanflix-admin/services/api/movieService.ts:64](../../myanflix-admin/services/api/movieService.ts#L64) | `updateCategory` |
| `DELETE` | `/categories/${id}` | [myanflix-admin/services/api/movieService.ts:68](../../myanflix-admin/services/api/movieService.ts#L68) | `deleteCategory` |
| `POST` | `/movies` | [myanflix-admin/services/api/movieService.ts:72](../../myanflix-admin/services/api/movieService.ts#L72) | `createMovie` |
| `POST` | `/movies/upload-placeholder` | [myanflix-admin/services/api/movieService.ts:102](../../myanflix-admin/services/api/movieService.ts#L102) | `createUploadPlaceholder` |
| `POST` | `/movies/durations/backfill` | [myanflix-admin/services/api/movieService.ts:122](../../myanflix-admin/services/api/movieService.ts#L122) | `backfillDurations` |
| `PUT` | `/movies/${id}` | [myanflix-admin/services/api/movieService.ts:140](../../myanflix-admin/services/api/movieService.ts#L140) | `updateMovie` |
| `DELETE` | `/movies/${id}` | [myanflix-admin/services/api/movieService.ts:144](../../myanflix-admin/services/api/movieService.ts#L144) | `deleteMovie` |
| `POST` | `/payment-accounts` | [myanflix-admin/services/api/paymentAccountService.ts:42](../../myanflix-admin/services/api/paymentAccountService.ts#L42) | `createAccount` |
| `PATCH` | `/payment-accounts/${id}` | [myanflix-admin/services/api/paymentAccountService.ts:46](../../myanflix-admin/services/api/paymentAccountService.ts#L46) | `updateAccount` |
| `DELETE` | `/payment-accounts/${id}` | [myanflix-admin/services/api/paymentAccountService.ts:50](../../myanflix-admin/services/api/paymentAccountService.ts#L50) | `deleteAccount` |
| `POST` | `/payment-accounts/types` | [myanflix-admin/services/api/paymentAccountService.ts:54](../../myanflix-admin/services/api/paymentAccountService.ts#L54) | `createType` |
| `PATCH` | `/payment-accounts/types/${id}` | [myanflix-admin/services/api/paymentAccountService.ts:58](../../myanflix-admin/services/api/paymentAccountService.ts#L58) | `updateType` |
| `DELETE` | `/payment-accounts/types/${id}` | [myanflix-admin/services/api/paymentAccountService.ts:62](../../myanflix-admin/services/api/paymentAccountService.ts#L62) | `deleteType` |
| `POST` | `/payment-accounts/${accountId}/transactions` | [myanflix-admin/services/api/paymentAccountService.ts:83](../../myanflix-admin/services/api/paymentAccountService.ts#L83) | `recordTransaction` |
| `PATCH` | `/peak-users/additional` | [myanflix-admin/services/api/peakUsersService.ts:10](../../myanflix-admin/services/api/peakUsersService.ts#L10) | `updateAdditional` |
| `POST` | `/roles` | [myanflix-admin/services/api/rolesService.ts:32](../../myanflix-admin/services/api/rolesService.ts#L32) | `createRole` |
| `PATCH` | `/roles/${id}` | [myanflix-admin/services/api/rolesService.ts:37](../../myanflix-admin/services/api/rolesService.ts#L37) | `updateRole` |
| `PUT` | `/roles/${id}/permissions` | [myanflix-admin/services/api/rolesService.ts:46](../../myanflix-admin/services/api/rolesService.ts#L46) | `setPermissions` |
| `DELETE` | `/roles/${id}` | [myanflix-admin/services/api/rolesService.ts:51](../../myanflix-admin/services/api/rolesService.ts#L51) | `deleteRole` |
| `POST` | `/series` | [myanflix-admin/services/api/seriesService.ts:86](../../myanflix-admin/services/api/seriesService.ts#L86) | `createSeries` |
| `PUT` | `/series/${id}` | [myanflix-admin/services/api/seriesService.ts:90](../../myanflix-admin/services/api/seriesService.ts#L90) | `updateSeries` |
| `PATCH` | `/series/${id}/status` | [myanflix-admin/services/api/seriesService.ts:95](../../myanflix-admin/services/api/seriesService.ts#L95) | `updateStatus` |
| `DELETE` | `/series/${id}` | [myanflix-admin/services/api/seriesService.ts:104](../../myanflix-admin/services/api/seriesService.ts#L104) | `deleteSeries` |
| `DELETE` | `/sms-gateway/binding` | [myanflix-admin/services/api/smsGatewayService.ts:16](../../myanflix-admin/services/api/smsGatewayService.ts#L16) | `resetBinding` |
| `POST` | `/staff` | [myanflix-admin/services/api/staffService.ts:11](../../myanflix-admin/services/api/staffService.ts#L11) | `createStaff` |
| `PATCH` | `/staff/${id}` | [myanflix-admin/services/api/staffService.ts:23](../../myanflix-admin/services/api/staffService.ts#L23) | `updateStaff` |
| `PATCH` | `/staff/${id}/password` | [myanflix-admin/services/api/staffService.ts:27](../../myanflix-admin/services/api/staffService.ts#L27) | `resetPassword` |
| `PATCH` | `/staff/${id}/status` | [myanflix-admin/services/api/staffService.ts:31](../../myanflix-admin/services/api/staffService.ts#L31) | `updateStatus` |
| `DELETE` | `/staff/${id}` | [myanflix-admin/services/api/staffService.ts:35](../../myanflix-admin/services/api/staffService.ts#L35) | `deleteStaff` |
| `POST` | `/subscription-plans` | [myanflix-admin/services/api/subscriptionService.ts:10](../../myanflix-admin/services/api/subscriptionService.ts#L10) | `createPlan` |
| `PUT` | `/subscription-plans/${id}` | [myanflix-admin/services/api/subscriptionService.ts:14](../../myanflix-admin/services/api/subscriptionService.ts#L14) | `updatePlan` |
| `POST` | `/subtitles` | [myanflix-admin/services/api/subtitleService.ts:16](../../myanflix-admin/services/api/subtitleService.ts#L16) | `upload` |
| `PATCH` | `/subtitles/${id}/set-default` | [myanflix-admin/services/api/subtitleService.ts:20](../../myanflix-admin/services/api/subtitleService.ts#L20) | `setDefault` |
| `DELETE` | `/subtitles/${id}` | [myanflix-admin/services/api/subtitleService.ts:24](../../myanflix-admin/services/api/subtitleService.ts#L24) | `remove` |
| `POST` | `/tmdb/movies/${movieId}/lookup` | [myanflix-admin/services/api/tmdbService.ts:94](../../myanflix-admin/services/api/tmdbService.ts#L94) | `lookupMovie` |
| `POST` | `/tmdb/movies/${movieId}/preview` | [myanflix-admin/services/api/tmdbService.ts:99](../../myanflix-admin/services/api/tmdbService.ts#L99) | `previewMovie` |
| `POST` | `/tmdb/movies/${movieId}/apply` | [myanflix-admin/services/api/tmdbService.ts:104](../../myanflix-admin/services/api/tmdbService.ts#L104) | `applyMovie` |
| `POST` | `/tmdb/series` | [myanflix-admin/services/api/tmdbService.ts:122](../../myanflix-admin/services/api/tmdbService.ts#L122) | `createSeries` |
| `POST` | `/tmdb/series/${seriesId}/preview` | [myanflix-admin/services/api/tmdbService.ts:139](../../myanflix-admin/services/api/tmdbService.ts#L139) | `previewSeries` |
| `POST` | `/tmdb/series/${seriesId}/apply` | [myanflix-admin/services/api/tmdbService.ts:143](../../myanflix-admin/services/api/tmdbService.ts#L143) | `applySeries` |
| `PATCH` | `/tracking/comments/${id}` | [myanflix-admin/services/api/trackingService.ts:62](../../myanflix-admin/services/api/trackingService.ts#L62) | `moderateComment` |
| `DELETE` | `/comments/${id}` | [myanflix-admin/services/api/trackingService.ts:76](../../myanflix-admin/services/api/trackingService.ts#L76) | `deleteComment` |
| `PATCH` | `/tracking/feedback/${id}` | [myanflix-admin/services/api/trackingService.ts:99](../../myanflix-admin/services/api/trackingService.ts#L99) | `updateFeedbackStatus` |
| `POST` | `/uploads/init` | [myanflix-admin/services/api/uploadService.ts:153](../../myanflix-admin/services/api/uploadService.ts#L153) | `init` |
| `POST` | `/uploads/${uploadId}/chunk` | [myanflix-admin/services/api/uploadService.ts:165](../../myanflix-admin/services/api/uploadService.ts#L165) | `uploadChunk` |
| `POST` | `/uploads/${uploadId}/complete` | [myanflix-admin/services/api/uploadService.ts:169](../../myanflix-admin/services/api/uploadService.ts#L169) | `complete` |
| `POST` | `/uploads/${movieId}/reprocess` | [myanflix-admin/services/api/uploadService.ts:174](../../myanflix-admin/services/api/uploadService.ts#L174) | `reprocess` |
| `POST` | `/uploads/${movieId}/finalize` | [myanflix-admin/services/api/uploadService.ts:185](../../myanflix-admin/services/api/uploadService.ts#L185) | `finalizeExternalUpload` |
| `POST` | `/uploads/image` | [myanflix-admin/services/api/uploadService.ts:198](../../myanflix-admin/services/api/uploadService.ts#L198) | `uploadImage` |
| `POST` | `/uploads/presign-batch` | [myanflix-admin/services/api/uploadService.ts:222](../../myanflix-admin/services/api/uploadService.ts#L222) | `presignBatch` |
| `POST` | `/uploads/multipart/init` | [myanflix-admin/services/api/uploadService.ts:238](../../myanflix-admin/services/api/uploadService.ts#L238) | `multipartInit` |
| `POST` | `/uploads/multipart/${sessionId}/parts` | [myanflix-admin/services/api/uploadService.ts:246](../../myanflix-admin/services/api/uploadService.ts#L246) | `multipartGetPartUrls` |
| `POST` | `/uploads/multipart/${sessionId}/complete` | [myanflix-admin/services/api/uploadService.ts:258](../../myanflix-admin/services/api/uploadService.ts#L258) | `multipartComplete` |
| `POST` | `/uploads/multipart/${sessionId}/abort` | [myanflix-admin/services/api/uploadService.ts:267](../../myanflix-admin/services/api/uploadService.ts#L267) | `multipartAbort` |
| `POST` | `/uploads/${movieId}/replace-begin` | [myanflix-admin/services/api/uploadService.ts:283](../../myanflix-admin/services/api/uploadService.ts#L283) | `replaceBegin` |
| `POST` | `/uploads/${movieId}/finalize-replace` | [myanflix-admin/services/api/uploadService.ts:293](../../myanflix-admin/services/api/uploadService.ts#L293) | `finalizeReplace` |
| `POST` | `/uploads/${movieId}/replace-cancel` | [myanflix-admin/services/api/uploadService.ts:298](../../myanflix-admin/services/api/uploadService.ts#L298) | `replaceCancel` |
| `PATCH` | `/users/${id}/role` | [myanflix-admin/services/api/userService.ts:113](../../myanflix-admin/services/api/userService.ts#L113) | `updateUserRole` |
| `PATCH` | `/users/${id}/status` | [myanflix-admin/services/api/userService.ts:118](../../myanflix-admin/services/api/userService.ts#L118) | `updateUserStatus` |
| `PATCH` | `/users/me/password` | [myanflix-admin/services/api/userService.ts:128](../../myanflix-admin/services/api/userService.ts#L128) | `changeMyPassword` |
| `POST` | `/users/${userId}/wallet-adjustments` | [myanflix-admin/services/api/userService.ts:137](../../myanflix-admin/services/api/userService.ts#L137) | `adjustBalance` |
| `POST` | `/withdrawals/${id}/payout-preparation` | [myanflix-admin/services/api/withdrawalService.ts:121](../../myanflix-admin/services/api/withdrawalService.ts#L121) | `queuePayoutPreparation` |
| `POST` | `/withdrawals/${id}/payout-preparation/confirm-failure` | [myanflix-admin/services/api/withdrawalService.ts:125](../../myanflix-admin/services/api/withdrawalService.ts#L125) | `confirmPayoutFailure` |
| `POST` | `/withdrawals/${id}/payout-preparation/reconcile-receipt` | [myanflix-admin/services/api/withdrawalService.ts:131](../../myanflix-admin/services/api/withdrawalService.ts#L131) | `reconcilePayoutReceipt` |
| `PATCH` | `/withdrawals/${id}/approve` | [myanflix-admin/services/api/withdrawalService.ts:158](../../myanflix-admin/services/api/withdrawalService.ts#L158) | `approve` |
| `PATCH` | `/withdrawals/${id}/verification` | [myanflix-admin/services/api/withdrawalService.ts:164](../../myanflix-admin/services/api/withdrawalService.ts#L164) | `reviewVerification` |
| `PATCH` | `/withdrawals/${id}/reject` | [myanflix-admin/services/api/withdrawalService.ts:175](../../myanflix-admin/services/api/withdrawalService.ts#L175) | `reject` |
| `PATCH` | `/withdrawals/${id}/transfer-account` | [myanflix-admin/services/api/withdrawalService.ts:192](../../myanflix-admin/services/api/withdrawalService.ts#L192) | `updateTransferAccount` |
