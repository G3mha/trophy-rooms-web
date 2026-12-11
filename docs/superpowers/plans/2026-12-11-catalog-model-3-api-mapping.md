# Web app to new API: operation inventory and mapping

Scope: `/Users/enriccogemha/Developer/trophy-rooms/trophy-rooms-web` against the new API schema (`trophy-rooms-backend` branch `catalog-model`, `schema.graphql` after Plan 3a Task 1). Read only. Paths below are relative to the web checkout unless absolute.

## 0. Read this first

**Vocabulary shift.** The old API's names do not line up with the new ones, so the mapping below keeps tripping on this:

| Old | New |
|---|---|
| `GameFamily` (title-level, `gameFamilyId`, route `/games/title/[slug]`) | `Game` |
| `Game` (one row per platform, route `/games/[id]`) | `Release` (an `Edition` on a `Platform`) |
| `GameVersion` | `Edition` (cover and dates move to `Release`) |
| `Bundle`, owned-DLC, "version + platform" collection row | `Product` + `Copy` |
| `UserGame` status (`setGameStatus`) | `Run.status` |
| `markAchievementComplete` (tick on the user) | `setRunAchievement(runId, ...)` (tick on a Run) |
| `GameRegion` (NTSC_U, PAL...) | `Region` (NORTH_AMERICA, EUROPE, JAPAN...), now on `Product` |

**Counting.** The four files define 102 operation documents (30+10 queries, 25+37 mutations) plus 6 inline ones (108 in all) (`GET_DLC_DETAIL`, `GET_BUNDLE_DETAIL`, `ADD/REMOVE_DLC_*`, `ADD/REMOVE_BUNDLE_*`). Nine mutations exist twice (`CreateGame`, `UpdateGame`, `DeleteGame`, `Create/Update/DeleteAchievement`, `Create/Update/DeleteAchievementSet`) in both `mutations.ts` and `admin_mutations.ts`. Only the `admin_mutations.ts` copies are imported (verified by grep); the `mutations.ts` copies are dead. Distinct live operations: **42 queries + 57 mutations = 99**. Fragments (`GAME_FRAGMENT`, `PROFILE_FRAGMENT`, ...) are not counted; they all need rewriting along with the operations that spread them.

**Other things that break outside the operation files.**
- `src/lib/apollo-wrapper.tsx` typePolicies: `Query.games` `keyArgs: ["filter","orderBy"]` and `Query.achievements` (the latter has no new equivalent).
- `codegen.ts` globs `src/**/*.ts(x)` against the live schema URL and writes `src/generated/graphql.ts`. The generated file is not committed (only `.gitkeep`) and nothing imports it, so codegen is a validator only. Every stale document will fail it.
- Optimistic cache edits in `src/lib/use-trophy-tick.ts` write `Achievement.isCompleted` and `earnedAt`; those fields do not exist in the new schema.
- Pages type their data with local interfaces (not generated types), so renames will not be caught by tsc. Plan for manual review.

## 1. Operation inventory

Files: Q = `src/graphql/queries.ts`, AQ = `admin_queries.ts`, M = `mutations.ts`, AM = `admin_mutations.ts`. "Used by" lists pages and components (pages are `src/app/<route>/page.tsx`).

| # | Operation | Kind | File | Used by | Old types and fields read |
|---|---|---|---|---|---|
| 1 | `GetGames` | query | Q | games/page, page (home), games/new (dup check); admin pickers use GetGamesAdmin | games(first,after,filter{search,platformId,hasAchievements},orderBy) -> Game (GameFields: gameFamilyId, platform, achievementCount, trophyCount, baseGames, esrbRating, screenshots...) |
| 2 | `GetGame` | query | Q | games/[id]/page + GameDetail.tsx; GameEditModal (admin) | game(id): GameFields + achievementSets{achievements{isCompleted earnedAt earnedPercent}} + versions{releaseDateFor} + gameFamily{platforms} + myCopy + dlcs + trophies{user} |
| 3 | `GetMe` | query | Q | Header, AdminModeContext (layout), admin/layout, activity, leaderboards, buylist, dashboard, trophy-room, games/page, games/new, games/[id] | me{id email name role achievementCount trophyCount gamesWithAchievementsCount createdAt stats{goldCount silverCount bronzeCount completionRate}} |
| 4 | `GetMyAchievements` | query | Q | dashboard | myAchievements(first,after) -> UserAchievement{createdAt achievement{title tier achievementSet{gameFamily}}} |
| 5 | `GetPopularGames` | query | Q | page (home) -> PopularShelf | popularGames(limit) -> Game{id title coverUrl achievementCount trophyCount platform} |
| 6 | `GetMyTrophies` | query | Q | page (home), dashboard, trophy-room | myTrophies(first,after){edges{node{id createdAt game{id title coverUrl}}} totalCount} |
| 7 | `GetMyProfile` | query | Q | profile, trophy-room | me{...ProfileFields: id name bio avatarUrl socialLinks showcase(list) x3} |
| 8 | `GetMyShowcaseCandidates` | query | Q | profile (ShowcaseEditor) | myShowcaseCandidates(list) -> [GameFamily] |
| 9 | `GetUser` | query | Q | users/[id]/page, users/[id]/buylist/page | user(id){ProfileFields + achievementCount trophyCount gamesWithAchievementsCount createdAt stats recentAchievements{achievement{tier achievementSet{gameFamily}}}} |
| 10 | `GetUserTrophies` | query | Q | users/[id]/page | userTrophies(userId,first,after) -> node{id createdAt game{id title coverUrl}} |
| 11 | `GetLeaderboardByTrophies` | query | Q | leaderboards | leaderboardByTrophies(limit){rank userId userName value secondaryValue} |
| 12 | `GetLeaderboardByAchievements` | query | Q | leaderboards | leaderboardByAchievements(limit) |
| 13 | `GetLeaderboardByGames` | query | Q | leaderboards | leaderboardByGamesPlayed(limit) |
| 14 | `GetFastestCompletions` | query | Q | leaderboards | fastestCompletions(limit){rank userId userName gameId gameTitle completionTimeHours completedAt} |
| 15 | `GetActivityFeed` | query | Q | activity | activityFeed(limit){id type(achievement/trophy) userId userName achievementId achievementTitle achievementTier gameFamilyId gameTitle earnedAt} |
| 16 | `GetRecentTrophyActivity` | query | Q | activity, page (home -> RecentPlatinums) | recentTrophyActivity(limit){id userId userName gameFamilyId gameTitle earnedAt} |
| 17 | `GetMyGameProgress` | query | Q | trophy-room -> ProfileGames | myGameProgress{gameFamilyId gameTitle gameCoverUrl earnedCount totalCount percentComplete hasTrophy trophyEarnedAt lastActivityAt} |
| 18 | `GetUserGameProgress` | query | Q | users/[id]/page -> ProfileGames | userGameProgress(userId) (same fields) |
| 19 | `GetGameStatus` | query | Q | GameStatusSelector (games/[id]) | getGameStatus(gameId){status platformId} |
| 20 | `GetMyGamesByStatus` | query | Q | library, journal, GameStatusSelector (refetch) | myGamesByStatus(status){id gameId gameTitle gameCoverUrl gameDescription achievementCount platformId platformName platformSlug status addedAt updatedAt} |
| 21 | `GetMyCollection` | query | Q | collection, CollectionSelector, AddToCollectionModal (refetch) | myCollection(region,isSealed,isComplete) -> CollectionItem{game bundle platform gameVersion hasDisc hasBox hasManual hasExtras isDigital isSealed region notes} |
| 22 | `GetMyCollectionForGame` | query | Q | CollectionSelector (games/[id]) | myCollectionForGame(gameId) |
| 23 | `GetCollectionStats` | query | Q | collection, CollectionSelector, AddToCollectionModal (refetch) | collectionStats{totalItems sealedCount completeCount byRegion} |
| 24 | `GetMyBuylist` | query | Q | buylist, BuylistSelector, MarkAsPurchasedModal | myBuylist(filter{priority,itemType},orderBy) -> BuylistItem{game gameVersion dlc bundle priority notes estimatedPrice itemType displayTitle displayCoverUrl addedAt} |
| 25 | `GetUserBuylist` | query | Q | users/[id]/buylist | userBuylist(userId,filter,orderBy) |
| 26 | `GetBuylistStats` | query | Q | buylist, MarkAsPurchasedModal (refetch) | buylistStats{totalItems totalEstimatedCost high/medium/lowPriorityCount gameCount dlcCount bundleCount} |
| 27 | `IsInBuylist` | query | Q | BuylistSelector | isInBuylist(gameId,dlcId,bundleId) |
| 28 | `GetGamesByTitle` | query | Q | games/title/[slug] | gamesByTitle(title) -> [Game] (per platform) |
| 29 | `GlobalSearch` | query | Q | page (home) -> GlobalSearch, profile/ShowcaseEditor | globalSearch(query,limit){items{id type(GAME/BUNDLE/DLC) title coverUrl subtitle} gameCount bundleCount dlcCount totalCount} |
| 30 | `GetMyPlayJournal` | query | Q | journal | myPlaySessions{id gameId game{...} playedOn minutes notes} + myPlayStats{totalMinutes sessionCount daysLogged currentStreakDays thisWeekMinutes} |
| 31 | `GetPlatforms` | query | AQ | admin/platforms, admin/dlcs, admin/games, admin/bundles, admin (index), games/page, games/new, GameStatusSelector, CollectionSelector, AddToCollectionModal, MarkAsPurchasedModal, GameEditModal, GameCloneModal | platforms{id name slug description consolePictureUrl promotionalPictures releases{id region releaseDate} gameCount createdAt updatedAt} |
| 32 | `GetGamesAdmin` | query | AQ | admin/games, admin/trophy-lists, admin (index), game-search-picker, GameEditModal | games(first,after,orderBy,filter{search}) -> GameFields |
| 33 | `GetAdminGames` | query | AQ | admin/games | adminGames(page,pageSize,search){items{id gameFamilyId title description coverUrl type baseGameFamilyIds platformId platformName platformSlug achievementSetCount} totalCount page pageSize totalPages} |
| 34 | `GetGameFamilies` | query | AQ | game-family-search-picker (admin/index) | gameFamiliesPage(page,pageSize,filter{search}){items{id title slug ... platforms achievementSetCount gameCount}} |
| 35 | `GetAchievementSetsAdmin` | query | AQ | admin/trophy-lists, admin/trophies, admin (index) | achievementSets(gameFamilyId,type,visibility) -> AchievementSet{createdByUserId achievementCount gameFamily{id title slug}} |
| 36 | `GetAchievementsAdmin` | query | AQ | admin/trophies | achievements(first,after,filter,orderBy) -> Achievement{achievementSet{...}} |
| 37 | `GetUsersAdmin` | query | AQ | admin/users, admin (index) | users(first,after,search) -> UserFields (with stats) |
| 38 | `GetGameVersions` | query | AQ | admin/game-versions | gameVersions(gameFamilyId) -> GameVersion{name slug description coverUrl releaseDate isDefault digitalOnly gameIds games dlcs achievementSetCount} |
| 39 | `GetDLCs` | query | AQ | admin/dlcs | dlcs(gameFamilyId) -> DLC{type description coverUrl releaseDate price platforms achievementSetCount} |
| 40 | `GetBundles` | query | AQ | admin/bundles, admin (index), bundles/page | bundles(type){name type description coverUrl releaseDate price platforms gameFamilies dlcs} |
| 41 | `GetDLCDetail` | query | dlcs/[id] | dlcs/[id] | dlc(id){name slug type description coverUrl effectiveCoverUrl releaseDate price isOwned gameFamily achievementSets{achievements{isCompleted earnedPercent}} bundles} |
| 42 | `GetBundleDetail` | query | bundles/[id] | bundles/[id] | bundle(id){name type description coverUrl releaseDate price isOwned gameFamilies{...} dlcs} |
| 43 | `CreateGameFamily` | mutation | M | games/new | createGameFamily(input{title description coverUrl platformIds}) -> {success gameFamilyId} |
| 44 | `MarkAchievementComplete` | mutation | M | lib/use-trophy-tick (dlcs/[id], games/[id]) | markAchievementComplete(achievementId) |
| 45 | `UnmarkAchievementComplete` | mutation | M | lib/use-trophy-tick | unmarkAchievementComplete(achievementId) |
| 46 | `SetGameStatus` | mutation | M | GameStatusSelector | setGameStatus(gameId,status,platformId) -> {userGameId status platformId} |
| 47 | `ClearGameStatus` | mutation | M | library, GameStatusSelector | clearGameStatus(gameId) |
| 48 | `AddToCollection` | mutation | M | CollectionSelector (games/[id]), AddToCollectionModal (collection) | addToCollection(input{gameId bundleId platformId gameVersionId hasDisc hasBox hasManual hasExtras isDigital isSealed region notes}) |
| 49 | `UpdateCollectionItem` | mutation | M | AddToCollectionModal | updateCollectionItem(id,input{platformId gameVersionId has* isDigital isSealed region notes}) |
| 50 | `RemoveFromCollection` | mutation | M | collection, CollectionSelector | removeFromCollection(id) |
| 51 | `AddToBuylist` | mutation | M | BuylistSelector | addToBuylist(input{gameId dlcId bundleId gameVersionId priority notes estimatedPrice}) |
| 52 | `RemoveFromBuylist` | mutation | M | buylist, BuylistSelector | removeFromBuylist(id) |
| 53 | `MarkAsPurchased` | mutation | M | MarkAsPurchasedModal (buylist) | markAsPurchased(id,platformId,purchasePrice,purchasedAt) |
| 54 | `LogPlaySession` | mutation | M | journal | logPlaySession(input{gameId playedOn minutes notes}) |
| 55 | `DeletePlaySession` | mutation | M | journal | deletePlaySession(id) |
| 56 | `DeleteMyAccount` | mutation | M | account | deleteMyAccount{success error} |
| 57 | `UpdateMyProfile` | mutation | M | profile | updateMyProfile(input{name bio avatarPath socialLinks}) -> {user{...ProfileFields}} |
| 58 | `SetProfileShowcase` | mutation | M | profile | setProfileShowcase(list,gameFamilyIds) |
| 59 | `CreateGame` | mutation | AM | admin/games, GameEditModal | createGame(input per-platform game: title platformId gameFamilyId description coverUrl releaseDate developer publisher genre esrbRating type baseGameIds...) |
| 60 | `UpdateGame` | mutation | AM | GameEditModal | updateGame(id,input{... platformDescription esrbRating baseGameIds}) |
| 61 | `DeleteGame` | mutation | AM | admin/games, AdminFloatingToolbar | deleteGame(id) -> {success deletedId} |
| 62 | `BulkDeleteGames` | mutation | AM | admin/games | bulkDeleteGames(ids) |
| 63 | `CloneGameToPlatform` | mutation | AM | GameCloneModal (AdminFloatingToolbar) | cloneGameToPlatform(gameId,targetPlatformId,copyAchievementSets) |
| 64 | `AddPlatformToGameFamily` | mutation | AM | GameCloneModal | addPlatformToGameFamily(gameFamilyId,platformId) |
| 65 | `CreatePlatform` | mutation | AM | admin/platforms | createPlatform(input) |
| 66 | `UpdatePlatform` | mutation | AM | admin/platforms | updatePlatform(id,input) |
| 67 | `DeletePlatform` | mutation | AM | admin/platforms | deletePlatform(id) |
| 68 | `BulkDeletePlatforms` | mutation | AM | admin/platforms | bulkDeletePlatforms(ids) |
| 69 | `CreatePlatformRelease` | mutation | AM | admin/platforms | createPlatformRelease(input{platformId region releaseDate}) |
| 70 | `UpdatePlatformRelease` | mutation | AM | admin/platforms | updatePlatformRelease |
| 71 | `DeletePlatformRelease` | mutation | AM | admin/platforms | deletePlatformRelease |
| 72 | `CreateAchievementSet` | mutation | AM | admin/trophy-lists | createAchievementSet(input{gameFamilyId title type visibility}) |
| 73 | `UpdateAchievementSet` | mutation | AM | admin/trophy-lists | updateAchievementSet(id,input{title visibility type}) |
| 74 | `DeleteAchievementSet` | mutation | AM | admin/trophy-lists | deleteAchievementSet(id) |
| 75 | `SetAchievementSetType` | mutation | AM | admin/trophy-lists | setAchievementSetType(id,type) |
| 76 | `BulkDeleteAchievementSets` | mutation | AM | admin/trophy-lists | bulkDeleteAchievementSets(ids) |
| 77 | `CreateAchievement` | mutation | AM | admin/trophies | createAchievement(input{achievementSetId title description iconUrl tier}) |
| 78 | `UpdateAchievement` | mutation | AM | admin/trophies | updateAchievement(id,input) |
| 79 | `DeleteAchievement` | mutation | AM | admin/trophies | deleteAchievement(id) |
| 80 | `BulkCreateAchievements` | mutation | AM | admin/trophies | bulkCreateAchievements(achievementSetId,achievements[]) |
| 81 | `BulkDeleteAchievements` | mutation | AM | admin/trophies | bulkDeleteAchievements(ids) |
| 82 | `SetUserRole` | mutation | AM | admin/users | setUserRole(userId,role) |
| 83 | `CreateGameVersion` | mutation | AM | admin/game-versions | createGameVersion(input{name slug description coverUrl releaseDate isDefault digitalOnly gameIds dlcIds}) |
| 84 | `UpdateGameVersion` | mutation | AM | admin/game-versions | updateGameVersion(id,input) |
| 85 | `DeleteGameVersion` | mutation | AM | admin/game-versions | deleteGameVersion(id) |
| 86 | `SetDefaultVersion` | mutation | AM | admin/game-versions | setDefaultVersion(id) |
| 87 | `BulkDeleteGameVersions` | mutation | AM | admin/game-versions | bulkDeleteGameVersions(ids) |
| 88 | `CreateDLC` | mutation | AM | admin/dlcs | createDLC(input{name slug type description coverUrl releaseDate price gameFamilyId platformIds}) |
| 89 | `UpdateDLC` | mutation | AM | admin/dlcs | updateDLC(id,input) |
| 90 | `DeleteDLC` | mutation | AM | admin/dlcs | deleteDLC(id) |
| 91 | `BulkDeleteDLCs` | mutation | AM | admin/dlcs | bulkDeleteDLCs(ids) |
| 92 | `CreateBundle` | mutation | AM | admin/bundles | createBundle(input{name type description coverUrl releaseDate price platformIds gameFamilyIds dlcIds}) |
| 93 | `UpdateBundle` | mutation | AM | admin/bundles | updateBundle(id,input) |
| 94 | `DeleteBundle` | mutation | AM | admin/bundles | deleteBundle(id) |
| 95 | `BulkDeleteBundles` | mutation | AM | admin/bundles | bulkDeleteBundles(ids) |
| 96 | `AddDLCToOwned` | mutation | dlcs/[id] | dlcs/[id] | addDLCToOwned(dlcId) |
| 97 | `RemoveDLCFromOwned` | mutation | dlcs/[id] | dlcs/[id] | removeDLCFromOwned(dlcId) |
| 98 | `AddBundleToOwned` | mutation | bundles/[id] | bundles/[id] | addBundleToOwned(bundleId) |
| 99 | `RemoveBundleFromOwned` | mutation | bundles/[id] | bundles/[id] | removeBundleFromOwned(bundleId) |

Not operations but worth knowing: `GET_ME` is fired by Header, AdminModeContext and admin/layout on every page, so `me.role` must keep working before anything else.

## 2. Mapping

Status: **MAPS** straight rename or reshape; **PARTIAL** some fields or behaviours have no equivalent; **GAP** the new API has nothing for it. In the notes, "obsolete" means the old feature does not exist under the new model; "NEW-API MISSING" means the web still needs it and the backend does not provide it (collected in section 5).

| # | Operation | New API equivalent | Status | What changes / what is missing |
|---|---|---|---|---|
| 1 | `GetGames` | games(first, after, search, platformSlug) { edges{node{id slug title coverUrl type releases{id coverUrl platform{id name slug}} achievementSets{id achievementCount countsTowardTrophy}}} pageInfo totalCount } | **PARTIAL** | No orderBy (backend sorts title asc, id asc), no hasAchievements filter, platformId becomes platformSlug. Game has no achievementCount/trophyCount/platform/platforms: derive from releases and achievementSets. Old Game (one per platform) is now Release, so GameGroup/groupGamesByTitle goes away. apollo-wrapper typePolicies keyArgs ["filter","orderBy"] must become ["search","platformSlug"]. NEW-API MISSING: sort options (home cover wall sorts ACHIEVEMENT_COUNT_DESC; games page offers 6 sorts). |
| 2 | `GetGame` | game(id/slug){id slug title description coverUrl developer publisher genre firstReleaseDate type editions{id name isDefault includedDlcs{id} releases{id coverUrl platform{id name slug} releaseDates{date region} gatingAchievementSets{id}}} releases{...} achievementSets{id title type visibility countsTowardTrophy dlc{id} releases{id} achievements{id title description iconUrl tier}} dlcs{id name slug coverUrl} relations{kind fromGame{..} toGame{..}}} + myRuns{id status progress{ticked total} achievements{achievement{id}} release{id}} for tick state | **PARTIAL** | Old per-platform Game id is now a Release id; page keys on Game slug/id and must pick a release. Tick state (isCompleted/earnedAt) no longer lives on Achievement: it is Run.achievements. Missing: achievement earnedPercent, esrbRating, screenshots, platformCoverUrl, myCopy (use myCollection), game.trophies holders (Trophy has no user field). Feature changes under the new model, not gaps: versions -> editions, dlcs list stays. |
| 3 | `GetMe` | me{id email name role createdAt} | **PARTIAL** | User has no achievementCount, trophyCount, gamesWithAchievementsCount or stats. Trophy count = myTrophies.totalCount. NEW-API MISSING for tier counts and completionRate. Role-only callers (Header, admin, AdminMode) are a straight MAPS. |
| 4 | `GetMyAchievements` | myRuns{id release{edition{game{id slug title}}} achievements{id earnedAt achievement{id title description iconUrl tier}}} | **PARTIAL** | No paginated earned-achievements feed. Flatten myRuns.achievements and sort by earnedAt client-side (unpaginated, loads every run). Feature is arguably obsolete: tick history is per run now. |
| 5 | `GetPopularGames` | none | **GAP** | Nothing in Query ranks games. NEW-API MISSING (or drop the shelf, or use recentRunActivity/activityFeed to fake it). Not obsolete: home page shows it. |
| 6 | `GetMyTrophies` | myTrophies(first,after){edges{node{id earnedAt release{id coverUrl platform{id name slug} edition{game{id slug title coverUrl}}} run{id completedAt}}} pageInfo totalCount} | **MAPS** | createdAt -> earnedAt, game -> release.edition.game. Trophy is one per user per Release (old: per game). |
| 7 | `GetMyProfile` | me{id name bio avatarUrl socialLinks{id network handle url} allTime:showcase(list:ALL_TIME){id title slug coverUrl} platinums:showcase(list:PLATINUMS){...} collection:showcase(list:COLLECTION){...}} | **MAPS** | Identical shape. showcase returns Game (old: GameFamily), same fields. |
| 8 | `GetMyShowcaseCandidates` | PLATINUMS: myTrophies.release.edition.game; COLLECTION: myCollection.product.releases.edition.game; ALL_TIME: autocompleteGames(query) or games(search) | **PARTIAL** | No myShowcaseCandidates query. Client derives candidates from trophies and copies, and must mirror the backend rule showcaseEligibleWhere (src/lib/profile.ts). Could be a NEW-API ask if the client rule drifts. |
| 9 | `GetUser` | user(id){id name bio avatarUrl createdAt socialLinks showcase(list) x3} | **PARTIAL** | Missing: achievementCount, gamesWithAchievementsCount, stats (gold/silver/bronze/completionRate), recentAchievements. ProfileHeader and RecentActivity lose data. NEW-API MISSING. |
| 10 | `GetUserTrophies` | userTrophies(userId,first,after){edges{node{id earnedAt release{...} }} totalCount} | **MAPS** | Same as GetMyTrophies. Note userId is ID! in new, old was ID! here too. |
| 11 | `GetLeaderboardByTrophies` | leaderboardByTrophies(limit)  same fields | **MAPS** | LeaderboardEntry identical. |
| 12 | `GetLeaderboardByAchievements` | leaderboardByAchievements(limit) | **MAPS** | Same. |
| 13 | `GetLeaderboardByGames` | leaderboardByGamesPlayed(limit) | **MAPS** | Same name and fields. |
| 14 | `GetFastestCompletions` | fastestCompletions(limit){rank userId userName gameId gameSlug gameTitle platformName platformSlug releaseId completionTimeHours completedAt} | **MAPS** | Adds release/platform and gameSlug. gameId is now the Game id, not the platform game. |
| 15 | `GetActivityFeed` | activityFeed(limit){id type(RUN/TROPHY) userId userName gameId gameSlug gameTitle releaseId platformName platformSlug runStatus happenedAt} | **PARTIAL** | Entry types are RUN and TROPHY, not achievement ticks. No achievementId/Title/Tier. ActivityFeedEntry must render run status changes instead of single achievements. NEW-API change in meaning, not a bug. |
| 16 | `GetRecentTrophyActivity` | recentTrophyActivity(limit){id userId userName gameId gameSlug gameTitle releaseId platformName platformSlug happenedAt} | **MAPS** | Renames: gameFamilyId -> gameId, earnedAt -> happenedAt. |
| 17 | `GetMyGameProgress` | myRuns{id status startedAt finishedAt completedAt progress{ticked total} release{id coverUrl edition{game{id slug title coverUrl}}}} + myTrophies for hasTrophy | **PARTIAL** | percentComplete = ticked/total computed client-side. One row per game becomes one row per run; group by game. No lastActivityAt (use finishedAt/startedAt; Run has no updatedAt). Release.coverUrl vs Game.coverUrl for art. |
| 18 | `GetUserGameProgress` | none: myRuns/run(id) are owner-only | **GAP** | Public profiles cannot show another user's in-progress games. NEW-API MISSING (userRuns(userId) or userGameProgress). Platinums half still works via userTrophies. |
| 19 | `GetGameStatus` | myRuns{id status release{id}} filtered client-side by releaseId | **PARTIAL** | No per-release run lookup. A release can have several runs; selector must choose (latest) or list. platformId is now Run.device (Platform) separate from the release's platform. |
| 20 | `GetMyGamesByStatus` | myRuns(status){id status startedAt finishedAt device{id name slug} release{id coverUrl platform{id name slug} edition{game{id slug title coverUrl description}}} progress{ticked total}} | **MAPS** | Same status enum (BACKLOG PLAYING PAUSED COMPLETED DROPPED). Rows are runs. No addedAt/updatedAt (ordering is updatedAt desc server-side). Links must go to the Game/Release, not old game id. |
| 21 | `GetMyCollection` | myCollection{id condition hasBox hasDisc hasExtras hasManual isSealed notes purchasePrice purchasedAt product{id name format region variant barcode frontImageUrl backImageUrl mediaCount platform{id name slug} releases{id edition{game{id slug title coverUrl}}} includedDlcs{id name}}} | **PARTIAL** | No args: region/sealed/complete filtering is client-side (region is Product.region, enum NORTH_AMERICA/EUROPE/JAPAN..., old GameRegion NTSC_U/PAL/...). isDigital = product.format==DIGITAL. Bundles and games both become Products. No createdAt/updatedAt on Copy. |
| 22 | `GetMyCollectionForGame` | myCollection filtered client-side by product.releases[].edition.game.id; or products(releaseId) then match copies | **PARTIAL** | No per-game copy query. Derivable. |
| 23 | `GetCollectionStats` | none: compute from myCollection | **GAP** | Obsolete as a server call, derivable client-side from myCollection (count, isSealed, hasDisc&&hasBox&&hasManual rule, product.region). Keep refetch on myCollection instead. |
| 24 | `GetMyBuylist` | myBuylist(filter{kind:PRODUCT/RELEASE, priority}, orderBy){id priority notes targetPrice addedAt product{id name frontImageUrl platform{..}} release{id coverUrl platform{..} edition{game{id slug title coverUrl}}}} | **PARTIAL** | itemType GAME/DLC/BUNDLE becomes kind RELEASE/PRODUCT; no DLC items (a DLC is bought inside a Product). estimatedPrice -> targetPrice. displayTitle/displayCoverUrl are gone: derive from release or product. Obsolete: dlc and bundle item types. |
| 25 | `GetUserBuylist` | userBuylist(userId, filter, orderBy)  same items as GetMyBuylist | **PARTIAL** | Same field changes as GetMyBuylist. |
| 26 | `GetBuylistStats` | buylistStats{totalItems totalTargetCost highPriorityCount mediumPriorityCount lowPriorityCount releaseCount productCount} | **MAPS** | Renames; dlcCount/bundleCount collapse into productCount. |
| 27 | `IsInBuylist` | isInBuylist(productId, releaseId) | **MAPS** | gameId -> releaseId, bundleId -> productId, dlcId dropped. Returns Boolean only: the selector's REMOVE needs a buylist item id, so it also needs myBuylist (it already reads it). |
| 28 | `GetGamesByTitle` | game(slug){...} (Game is already the title) | **MAPS** | Slug in the URL was derived client-side from the title; new Game.slug is real. Page collapses into the Game page. |
| 29 | `GlobalSearch` | globalSearch(query,limit){items{id type(GAME/RELEASE/PRODUCT/DLC) title coverUrl subtitle gameSlug} totalCount} | **MAPS** | Per-type counts dropped. Result type BUNDLE -> PRODUCT; add RELEASE; use gameSlug for links. Item id meaning depends on type. Also available: autocomplete/autocompleteGames for pickers. |
| 30 | `GetMyPlayJournal` | myPlaySessions(from,to,limit,runId){id minutes notes playedOn createdAt run{id status release{id platform{..} edition{game{id slug title coverUrl}}}}} + myPlayStats{same 5 fields} | **MAPS** | Sessions hang off a Run, not a game. Stats identical. |
| 31 | `GetPlatforms` | platforms{id name slug kind hasReleases description consolePictureUrl promotionalPictures launchDates{region date} compatibleWith{method note platform{id name slug}}} | **PARTIAL** | releases -> launchDates (region is String; date is DateTime), gameCount/createdAt/updatedAt dropped. New kind, hasReleases, compatibleWith. Platform pickers for 'copy platform' and 'run device' now have different meaning (see sections 2 notes). |
| 32 | `GetGamesAdmin` | games(first,after,search){edges{node{id slug title coverUrl releases{id platform{..}}}} pageInfo totalCount} | **MAPS** | Same as GetGames without orderBy. Pickers can use autocompleteGames(query). |
| 33 | `GetAdminGames` | games(first,after,search) with releases{platform} per row | **PARTIAL** | Offset paging (page/pageSize/totalPages) has no equivalent: cursor only. One row per platform game becomes one row per Game, platforms as chips. NEW-API MISSING if the numbered pager must stay. |
| 34 | `GetGameFamilies` | games(first,after,search) or autocompleteGames(query) | **MAPS** | Old GameFamily == new Game. Picker can use autocompleteGames. |
| 35 | `GetAchievementSetsAdmin` | game(id){achievementSets{id title type visibility countsTowardTrophy achievementCount dlc{id name} releases{id}}} | **PARTIAL** | No top-level achievementSets query, so no all-sets listing and no type/visibility server filter. AchievementSet has no game back-reference and no createdByUserId. Admin page must be per-game. NEW-API MISSING: achievementSets query (or AchievementSet.game). |
| 36 | `GetAchievementsAdmin` | none; autocompleteAchievements(query,limit){id title iconUrl gameSlug gameTitle} for search; game(id).achievementSets.achievements for browsing | **GAP** | No achievements connection and Achievement has no achievementSet back-reference. NEW-API MISSING. Page can be rebuilt browse-by-game, but cross-game search/pagination needs a query. |
| 37 | `GetUsersAdmin` | users(first,after,search){edges{node{id email name role createdAt}} pageInfo totalCount} | **PARTIAL** | Same args. Stats columns (trophyCount, achievementCount) gone. |
| 38 | `GetGameVersions` | game(id){editions{id name slug description isDefault includedDlcs{id name} releases{id coverUrl platform{id name slug}}}} | **PARTIAL** | GameVersion -> Edition. coverUrl/releaseDate now per Release (releaseDates{date region}); digitalOnly obsolete (Product.format DIGITAL); games[] -> releases[]. No query without a game id. |
| 39 | `GetDLCs` | game(id){dlcs{id name slug type description coverUrl}} | **PARTIAL** | DLC has no price, releaseDate, platforms, achievementSetCount. Obsolete: price (belongs to Product/Copy). Release-dating DLC is not modelled. DLC does not expose its Releases (CreateDlcInput.releaseIds exists on write only). |
| 40 | `GetBundles` | products(releaseId) per release; product(id) | **GAP** | products requires a releaseId. No list-all or search of Products, so /bundles and the admin bundle table have nothing to list. Obsolete as 'bundles' (compilation = Product), but NEW-API MISSING a product browser (products(search, platformId, region, first, after)). |
| 41 | `GetDLCDetail` | dlc(id){id name slug type description coverUrl game{id slug title coverUrl}} + game(id).achievementSets filtered by dlc.id | **PARTIAL** | DLC has no achievementSets, bundles, price, releaseDate, isOwned. Lists come from Game.achievementSets where set.dlc.id matches. Ownership is a Copy of a Product whose includedDlcs has this DLC. Tick state via Run. |
| 42 | `GetBundleDetail` | product(id){id name format region variant barcode frontImageUrl backImageUrl contents mediaCount releaseDate platform{..} releases{id platform{..} edition{game{id slug title coverUrl}}} includedDlcs{id name coverUrl game{..}}} | **PARTIAL** | Replaced by a Product page. price/isOwned gone (owned = a Copy: myCollection filtered by product.id). Page is obsolete as 'bundle', needed as 'product'. |
| 43 | `CreateGameFamily` | createGame(input{title description coverUrl ...}) -> id (auto-creates default Edition 'Standard'), then game(id){editions{id}}, then createRelease(input{editionId platformId coverUrl}) per platform | **PARTIAL** | Three-step flow instead of one call. Result is CatalogMutationResult{success id error}. Role TRUSTED+. No transaction: handle partial failure. |
| 44 | `MarkAchievementComplete` | setRunAchievement(runId, achievementId, earned:true) -> {run{progress completedAt achievements} trophy{id earnedAt}} | **MAPS** | Needs a runId: user must have a run of the release (createRun first). Response carries trophy, replacing the page's 'refetch if platinum changes' heuristic. Optimistic cache edit of Achievement.isCompleted must target Run.achievements / Run.progress instead. |
| 45 | `UnmarkAchievementComplete` | setRunAchievement(runId, achievementId, earned:false) | **MAPS** | Same as above. Untick may remove/move the Trophy. |
| 46 | `SetGameStatus` | createRun(input{releaseId status deviceId method subscription copyId startedAt}) or updateRun(id,input{status ...}) | **PARTIAL** | Status lives on Run.status. gameId -> releaseId; platformId -> deviceId (+ method). 'Add to library' creates a run. PlayMethod/subscription pickers are new. |
| 47 | `ClearGameStatus` | deleteRun(id) | **MAPS** | Needs run id (from myRuns). Deleting an earning run can move or remove the Trophy. |
| 48 | `AddToCollection` | addCopy(input{productId! condition hasBox hasDisc hasExtras hasManual isSealed notes purchasePrice purchasedAt}) -> {copy} | **PARTIAL** | Copy must reference an existing Product. platform/region/isDigital/version move to the Product (platformId, region, format, variant). Flow needs productByBarcode / products(releaseId) / createProduct first (section 4). Obsolete: free-form gameId+platform copy. |
| 49 | `UpdateCollectionItem` | updateCopy(id,input{condition hasBox hasDisc hasExtras hasManual isSealed notes purchasePrice purchasedAt}) | **PARTIAL** | platformId/gameVersionId/region/isDigital cannot be changed on a Copy; switching product means removeCopy + addCopy. |
| 50 | `RemoveFromCollection` | removeCopy(id) | **MAPS** | Same. |
| 51 | `AddToBuylist` | addToBuylist(input{releaseId / productId, priority, notes, targetPrice}) | **MAPS** | gameId -> releaseId, bundleId -> productId, estimatedPrice -> targetPrice. DLC buylist items gone (obsolete). A game buylist entry must name a release (platform), not a game. |
| 52 | `RemoveFromBuylist` | removeFromBuylist(id) | **MAPS** | Same. |
| 53 | `MarkAsPurchased` | markAsPurchased(id, input{productId condition notes purchasePrice purchasedAt}) -> BuylistMutationResult{copy} | **PARTIAL** | Input is now an object and may need productId (a release-kind item has none until the user picks a Product). platformId pick goes away. |
| 54 | `LogPlaySession` | logPlaySession(input{runId! playedOn! minutes! notes}) | **MAPS** | Needs runId: pick or start a Run for the chosen release first. Server caps minutes (MAX_MINUTES). Also new updatePlaySession. |
| 55 | `DeletePlaySession` | deletePlaySession(id) | **MAPS** | Same. |
| 56 | `DeleteMyAccount` | deleteMyAccount{success error} | **MAPS** | Same. |
| 57 | `UpdateMyProfile` | updateMyProfile(input{name bio avatarPath socialLinks{network handle}}) -> ProfileMutationResult{user} | **MAPS** | Same. |
| 58 | `SetProfileShowcase` | setProfileShowcase(list, gameIds) | **MAPS** | Rename gameFamilyIds -> gameIds (Game id). |
| 59 | `CreateGame` | New family: createGame(input{title slug description coverUrl developer publisher genre firstReleaseDate type}); new platform of existing family: createRelease(input{editionId platformId coverUrl description igdbId}); dates: setReleaseDate(releaseId region date); remake/mod link: relateGames(from kind to) | **PARTIAL** | One call becomes up to four. No esrbRating, screenshots, platformDescription (-> Release.description). baseGames -> relateGames(REMAKE_OF/BASED_ON). Role TRUSTED. |
| 60 | `UpdateGame` | updateGame(id,input{title description coverUrl developer publisher genre firstReleaseDate type}) + updateRelease(id,input{coverUrl description igdbId}) + setReleaseDate + relateGames | **PARTIAL** | Split between Game and Release. esrbRating/screenshots missing (NEW-API MISSING if still shown; GameDetail renders Age rating). No way to remove a relation (relateGames only). |
| 61 | `DeleteGame` | none (only deleteProduct, deleteRun, deleteAchievement, deleteAchievementSet exist) | **GAP** | NEW-API MISSING: deleteGame, deleteRelease, deleteEdition. Needed for admin cleanup. |
| 62 | `BulkDeleteGames` | none | **GAP** | builder.ts declares BulkDeleteResult but no mutation returns it. NEW-API MISSING (or loop deleteGame once it exists). |
| 63 | `CloneGameToPlatform` | createRelease(input{editionId platformId}) then updateAchievementSet(id,input{releaseIds}) per list to link | **PARTIAL** | No clone. Linking lists to the new release is explicit, which is the new model (one list shared by releases). Obsolete: copying achievement sets (they are linked, not copied). |
| 64 | `AddPlatformToGameFamily` | createRelease(input{editionId platformId}) | **MAPS** | Needs the target Edition (default one). |
| 65 | `CreatePlatform` | createPlatform(input{name slug description consolePictureUrl kind hasReleases}) | **MAPS** | Adds kind/hasReleases. Role ADMIN. |
| 66 | `UpdatePlatform` | none (setCompatibility(deviceId,method,note,playsId) only) | **GAP** | NEW-API MISSING: updatePlatform. |
| 67 | `DeletePlatform` | none | **GAP** | NEW-API MISSING: deletePlatform. |
| 68 | `BulkDeletePlatforms` | none | **GAP** | NEW-API MISSING. |
| 69 | `CreatePlatformRelease` | none (Platform.launchDates is read-only; setReleaseDate is for Release) | **GAP** | NEW-API MISSING: platform launch-date mutations. Probably low value; could be dropped from the UI. |
| 70 | `UpdatePlatformRelease` | none | **GAP** | As above. |
| 71 | `DeletePlatformRelease` | none | **GAP** | As above. |
| 72 | `CreateAchievementSet` | createAchievementSet(input{gameId! releaseIds![] title type dlcId visibility}) | **MAPS** | releaseIds is required (>=1 release of the Game). Optional dlcId. countsTowardTrophy is not settable via the API by design. |
| 73 | `UpdateAchievementSet` | updateAchievementSet(id,input{title visibility releaseIds}) | **PARTIAL** | type is not updatable here (see SetAchievementSetType). releaseIds replaces the link set. |
| 74 | `DeleteAchievementSet` | deleteAchievementSet(id) | **MAPS** | Server settles trophies. |
| 75 | `SetAchievementSetType` | none (type only in CreateAchievementSetInput) | **GAP** | NEW-API MISSING: type on UpdateAchievementSetInput. Missing-by-design? CLAUDE.md says countsTowardTrophy is data curation, but is silent about type. |
| 76 | `BulkDeleteAchievementSets` | loop deleteAchievementSet(id) | **GAP** | No bulk mutation; client loop works but is N round trips and N trophy settles. |
| 77 | `CreateAchievement` | createAchievement(input{achievementSetId! title! description iconUrl tier}) | **MAPS** | Same inputs. |
| 78 | `UpdateAchievement` | updateAchievement(id,input{title description iconUrl tier}) | **MAPS** | Same. |
| 79 | `DeleteAchievement` | deleteAchievement(id) | **MAPS** | Same. |
| 80 | `BulkCreateAchievements` | loop createAchievement | **GAP** | NEW-API MISSING for bulk import (the scripts use Prisma directly). Client loop is N calls. |
| 81 | `BulkDeleteAchievements` | loop deleteAchievement | **GAP** | As above. |
| 82 | `SetUserRole` | setUserRole(userId, role) -> UserRoleMutationResult{user} | **MAPS** | Same. Role ADMIN. |
| 83 | `CreateGameVersion` | createEdition(input{gameId! name! slug description isDefault includedDlcIds}) | **PARTIAL** | GameVersion -> Edition. coverUrl/releaseDate/digitalOnly/gameIds dropped: cover and dates move to Release (updateRelease, setReleaseDate); releases of an edition are created with createRelease. |
| 84 | `UpdateGameVersion` | updateEdition(id,input{name description isDefault includedDlcIds}) | **PARTIAL** | Same drops. Slug not updatable. |
| 85 | `DeleteGameVersion` | none | **GAP** | NEW-API MISSING: deleteEdition. |
| 86 | `SetDefaultVersion` | updateEdition(id,input{isDefault:true}) | **MAPS** | One default edition per game is enforced by the backend. |
| 87 | `BulkDeleteGameVersions` | none | **GAP** | NEW-API MISSING. |
| 88 | `CreateDLC` | createDlc(input{gameId! name! slug type description coverUrl releaseIds[]}) | **PARTIAL** | price/releaseDate dropped (obsolete: price lives on Copy/Product). platformIds -> releaseIds. |
| 89 | `UpdateDLC` | updateDlc(id,input{name description coverUrl type releaseIds}) | **PARTIAL** | Same drops. |
| 90 | `DeleteDLC` | none | **GAP** | NEW-API MISSING: deleteDlc. |
| 91 | `BulkDeleteDLCs` | none | **GAP** | NEW-API MISSING. |
| 92 | `CreateBundle` | createProduct(input{name! format! platformId! region! releaseIds![] includedDlcIds barcode serial variant contents mediaCount storefront releaseDate}) | **PARTIAL** | Bundle -> Product (compilation). Needs platform, region, format. Cover is separate: setProductImage(productId side path). Role USER may create products; admin is not required. |
| 93 | `UpdateBundle` | updateProduct(id,input) | **MAPS** | Same reshape as create. |
| 94 | `DeleteBundle` | deleteProduct(id) | **MAPS** | ADMIN only. Duplicates: mergeProducts(keepId, mergeId). |
| 95 | `BulkDeleteBundles` | loop deleteProduct | **GAP** | No bulk mutation. |
| 96 | `AddDLCToOwned` | none | **GAP** | Obsolete: DLC is owned through a Copy of a Product whose includedDlcs contains it. 'Add to owned' becomes the add-a-copy flow, not a mutation on DLC. |
| 97 | `RemoveDLCFromOwned` | none (removeCopy(copyId)) | **GAP** | Obsolete, as above. |
| 98 | `AddBundleToOwned` | addCopy(input{productId}) | **MAPS** | Bundle = Product. Straight call when the Product exists. |
| 99 | `RemoveBundleFromOwned` | removeCopy(id) | **MAPS** | Needs the Copy id: find via myCollection where product.id matches. |

**Totals (99 distinct live operations):** MAPS 40, PARTIAL 35, GAP 24.
Queries (42): MAPS 16, PARTIAL 21, GAP 5. Mutations (57): MAPS 24, PARTIAL 14, GAP 19.

GAP breakdown by cause:
- Obsolete under the new model (no work needed): `GetCollectionStats` (derive from `myCollection`), `AddDLCToOwned`, `RemoveDLCFromOwned` (ownership is a Copy of a Product with `includedDlcs`).
- New API missing something the web still needs: `GetPopularGames`, `GetUserGameProgress`, `GetBundles` (product browser), `GetAchievementsAdmin`, every admin delete (`DeleteGame`, `DeletePlatform`, `DeleteGameVersion`, `DeleteDLC`) and bulk delete, `UpdatePlatform`, platform launch-date mutations, `SetAchievementSetType`, `BulkCreateAchievements`.
- Bulk mutations: no `bulk*` mutation exists. `BulkDeleteResult` is declared in `src/schema/builder.ts` but no field returns it. A client loop is a workaround, not a mapping.


## 3. Pages by impact

35 pages: 9 data rewire only, 15 layout must change, 5 replaced, 6 no API use.

### Data rewire only (9)
- `account/page.tsx`: `deleteMyAccount` unchanged.
- `activity/page.tsx`: `activityFeed` and `recentTrophyActivity` renames, but the feed entries are now RUN/TROPHY events with no achievement title or tier, so `ActivityFeedEntry` copy changes slightly.
- `buylist/page.tsx`: `myBuylist`, `buylistStats`, `removeFromBuylist`, `markAsPurchased` rename. The item-type filter tabs (Game/DLC/Bundle) become Release/Product. `MarkAsPurchasedModal` drops its platform picker and may need a product picker.
- `users/[id]/buylist/page.tsx`: `user` (profile fields only) and `userBuylist`.
- `leaderboards/page.tsx`: all four queries map; only `fastestCompletions` gains fields.
- `profile/page.tsx`: `me` profile fields, `updateMyProfile`, `setProfileShowcase(gameIds)` map. `ShowcaseEditor` needs candidate lists derived client-side (no `myShowcaseCandidates`).
- `admin/users/page.tsx`: `users`, `setUserRole`. Stats columns drop.
- `admin/page.tsx`: dashboard counts use `platforms`, `games`, `achievementSets`, `users`, `bundles`. Counts per `GetAchievementSetsAdmin` and `GetBundles` have no equivalent query, so those two tiles need `totalCount` from elsewhere or removal.
- `page.tsx` (home): `globalSearch`, `myTrophies`, `recentTrophyActivity` map. The cover wall sorts by achievement count and `PopularShelf` uses `popularGames`; both are NEW-API MISSING. Ship with a title-sorted wall and no shelf, or add the backend pieces.

### Layout must change with the model (15)
- `games/page.tsx`: grouping-by-title logic (`groupGamesByTitle`) disappears because `Game` is already the title. Platform filter uses `platformSlug`; the six sort options and `hasAchievements` filter have no backend support. Cards list platforms from `releases`.
- `games/[id]/page.tsx` + `GameDetail.tsx`: now a Game page. Old per-platform id becomes a Release choice. Tabs: Trophies (gating lists of the chosen release), Editions, DLC. Tick state comes from the user's Run for that release, so the page needs "start a run" before ticking. Holders list has no data source. `GameStatusSelector`, `BuylistSelector`, `CollectionSelector` are embedded here and each changes (see section 4).
- `library/page.tsx`: a list of Runs, not games. Same release can appear twice. Platform label becomes device/method.
- `journal/page.tsx`: sessions belong to Runs; the "log" form picks a run (or starts one) instead of a game.
- `collection/page.tsx`: items are Copies of Products; region/format/variant are product attributes; stats and filters computed client-side; `AddToCollectionModal` becomes the add-a-copy flow.
- `dlcs/[id]/page.tsx`: DLC has no price, release date, owned flag, bundles or achievement sets. Lists come from `Game.achievementSets` where `dlc.id` matches; ticks need a Run.
- `dashboard/page.tsx`: `myAchievements`, `stats` and `gamesWithAchievementsCount` have no equivalent. Rebuild from `myRuns` and `myTrophies`.
- `trophy-room/page.tsx`: header stats (gold/silver/bronze, completion rate, achievement count) missing; progress grid comes from `myRuns` grouped by game.
- `users/[id]/page.tsx`: same as trophy-room, plus other users' in-progress games have no query, so the page shows Platinums and showcases only.
- `admin/games/page.tsx`: table rows were per-platform games with numbered paging; new rows are Games with cursor paging, with Releases and Editions as child records.
- `admin/game-versions/page.tsx`: becomes Editions; cover, date and digital-only fields leave the form; per-game only.
- `admin/dlcs/page.tsx`: drops price and release date; platform picker becomes release picker; no delete.
- `admin/platforms/page.tsx`: launch-date CRUD, update and delete have no mutations. Reduce to create plus compatibility editing until the backend adds them.
- `admin/trophies/page.tsx`: cross-game achievement table (`achievements` query) has no source. Becomes browse-by-game via `Game.achievementSets.achievements`.
- `admin/trophy-lists/page.tsx`: list type cannot be changed after create; lists need `releaseIds` (and optional `dlcId`) at create; no all-lists query.

### Replaced by a new page or flow (5)
- `bundles/[id]/page.tsx`: becomes a Product page (`product(id)`).
- `bundles/page.tsx`: no `products` listing query. Drop, or add a backend product browser.
- `admin/bundles/page.tsx`: becomes an admin Products page (create/update/delete/merge). Needs a listing query.
- `games/title/[slug]/page.tsx`: merged into the Game page (`game(slug:)`).
- `games/new/page.tsx`: `createGame` then `createRelease` per platform; sits better inside the admin Game flow.

### No API use (6)
- `accessibility/page.tsx`, `age-rating/page.tsx`, `privacy/page.tsx`, `terms/page.tsx`: static copy. `privacy` must still list any new third-party data collectors the port adds (per the repo's compliance rules).
- `sign-in/[[...sign-in]]/page.tsx`, `sign-up/[[...sign-up]]/page.tsx`: Supabase auth only, no GraphQL.

## 4. New-model features with no page yet

Operation names are from the new SDL.

- **Release page** (`/releases/[id]` or a Game page section): `release(id)` {platform, edition{game}, releaseDates{region date}, products{...}, achievementSets, gatingAchievementSets, coverUrl}. Shows which lists gate the trophy.
- **Edition view**: `game(id).editions` {includedDlcs, releases}. Admin: `createEdition`, `updateEdition`.
- **Product page**: `product(id)`, `productByBarcode(barcode)`, `products(releaseId)`; admin/user writes `createProduct`, `updateProduct`, `setProductImage(productId, side, path)`, admin `deleteProduct`, `mergeProducts(keepId, mergeId)`.
- **Add-a-copy flow with product creation and barcode entry**: `productByBarcode` -> else `products(releaseId)` -> else `createProduct(input{barcode serial format region platformId releaseIds ...})` + `setProductImage` -> `addCopy(input{productId condition ...})`. Then `updateCopy`, `removeCopy`, `myCollection`.
- **Runs (start, finish, device, method)**: `createRun(input{releaseId status deviceId method subscription copyId startedAt finishedAt})`, `updateRun`, `deleteRun`, `myRuns(status)`, `run(id)` {progress, achievements, trophy history}. Device and method pickers use `platforms{compatibleWith{method note platform}}` (suggestion only, never enforced). Enums `PlayMethod`, `RunSubscription`, `RunStatus`.
- **Ticking and trophy award**: `setRunAchievement` returns `{run, trophy}`; `Trophy.history`, `Trophy.run` for a "your completions" list.
- **Play sessions per run**: `logPlaySession(runId)`, `updatePlaySession`, `deletePlaySession`, `myPlaySessions(runId, from, to)`.
- **Sell list**: `addToSellList`, `updateSellListItem`, `removeFromSellList`, `markAsSold`, `mySellList(filter, orderBy)`, `mySellHistory`, `sellListStats`, `sellListItem(id)`, `isInSellList(copyId)`.
- **Game relations**: `Game.relations{kind fromGame toGame}` (REMAKE_OF, BASED_ON) shown on the Game page; admin `relateGames(from, kind, to)`.
- **Buylist item editing**: `updateBuylistItem`, `buylistItem(id)` (old UI had no edit).
- **Platform page**: `platform(slug)` with `compatibleWith`; admin `setCompatibility`.
- **Release dates admin**: `setReleaseDate(releaseId, region, date)`.
- **Activity**: `recentRunActivity(limit)` (new feed of run events), alongside `activityFeed`.
- **Pickers**: `autocomplete`, `autocompleteGames`, `autocompleteAchievements` can replace several admin pickers and `GlobalSearch` for the showcase editor.

## 5. API gaps to fix in the backend

Each cites what I looked for in the SDL. Ordered by how many ported pages they block.

1. **User stats and counts.** `type User` has only id, email, name, role, bio, avatarUrl, socialLinks, showcase, createdAt, updatedAt. Missing: achievementCount, trophyCount, gamesWithAchievementsCount, stats{goldCount silverCount bronzeCount completionRate}. Blocks ProfileHeader (trophy-room, users/[id]), dashboard, admin/users columns.
2. **Another user's run progress.** `Query.myRuns` and `run(id)` are owner-only; no `userRuns(userId)` or `userGameProgress`. Blocks the in-progress grid on `users/[id]`.
3. **Sorting and filtering games.** `Query.games(after, before, first, last, platformSlug, search)` only. No orderBy (resolver hard-codes title asc), no hasAchievements, and `Game` has no achievementCount or trophyCount. Blocks games page sort options and the home cover wall.
4. **Popular games.** No `popularGames` or equivalent ranking in `type Query`. Blocks the home shelf.
5. **Trophy holders.** `type Trophy` has no `user`; `Game` and `Release` have no `trophies` field. Blocks the "holders" list on the Game page.
6. **Admin deletes and updates.** `type Mutation` has `deleteProduct`, `deleteRun`, `deleteAchievement`, `deleteAchievementSet`, `deleteMyAccount`, `deletePlaySession` only. Missing: `deleteGame`, `deleteRelease`, `deleteEdition`, `deleteDlc`, `deletePlatform`, `updatePlatform`, and mutations for `PlatformRelease` launch dates. Blocks admin/games, admin/game-versions, admin/dlcs, admin/platforms cleanup.
7. **Bulk mutations.** `BulkDeleteResult` type exists (builder.ts) with no mutation returning it; no `bulkCreateAchievements`. Client loops are possible; decide whether to add them.
8. **Achievement and list lookup for admin.** No top-level `achievementSets` or `achievements` query; `AchievementSet` has no `game` field and `Achievement` has no `achievementSet` field. Blocks admin/trophies and the global list view in admin/trophy-lists and admin dashboard counts.
9. **Achievement set type change.** `UpdateAchievementSetInput` has title, visibility, releaseIds only; old `setAchievementSetType` has no equivalent.
10. **Product browse.** `Query.products(releaseId: ID!)` requires a release. No list or search over all Products. Blocks `/bundles`, admin products table and the "find an existing product" step when no release is chosen yet.
11. **DLC detail.** `type DLC` has id, name, slug, type, description, coverUrl, game only. Missing achievementSets, releases, price, releaseDate. Workable from `Game.achievementSets` but `DLC.releases` is needed to show where it applies (writes accept `releaseIds`).
12. **Per-game and per-release user state.** No `myRun(releaseId)` or `Game.myRuns`, `Game.myCopies`; client filters `myRuns` and `myCollection`. Works, but loads the whole list on every Game page. Nice to have.
13. **Achievement rarity.** `type Achievement` has no earnedPercent; `AchievementCard` shows "% of players". Drop or add.
14. **Activity detail.** `type ActivityEntry` has no achievement title or tier; old "achievement" feed rows cannot be shown. Only matters if per-tick feed entries are wanted.
15. **Game metadata.** `type Game` has no esrbRating or screenshots; `GameDetail` shows Age rating. `Platform` has no gameCount.
16. **Offset paging for admin tables.** Old `adminGames` and `gameFamiliesPage` returned page/pageSize/totalPages; `games` is cursor-only.

Unverified: whether `Copy.product` reachable through `myCollection` returns `Product.releases` cheaply for large collections (I did not read the resolvers' performance). Also not checked: the old API's exact `GameRegion`/`GameStatus` enums beyond what the web UI uses.
