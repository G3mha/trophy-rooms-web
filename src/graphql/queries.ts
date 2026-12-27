import { gql } from "@apollo/client";

// Catalog API fragments, shared by every page so each shape is defined once
export const GAME_CARD_FIELDS = gql`
  fragment GameCardFields on Game {
    id
    slug
    title
    coverUrl
    firstReleaseDate
    releases {
      id
      platform {
        id
        slug
        name
      }
    }
  }
`;

export const RELEASE_FIELDS = gql`
  fragment ReleaseFields on Release {
    id
    coverUrl
    platform {
      id
      slug
      name
    }
    releaseDates {
      date
      region
    }
  }
`;

export const RUN_FIELDS = gql`
  fragment RunFields on Run {
    id
    status
    progress {
      ticked
      total
    }
    startedAt
    finishedAt
    completedAt
    release {
      id
      coverUrl
      platform {
        id
        slug
        name
      }
      edition {
        name
        game {
          id
          slug
          title
          coverUrl
        }
      }
    }
    device {
      id
      slug
      name
    }
    method
    subscription
    copy {
      id
    }
    notes
  }
`;

export const PRODUCT_CARD_FIELDS = gql`
  fragment ProductCardFields on Product {
    id
    name
    format
    region
    variant
    frontImageUrl
    platform {
      id
      slug
      name
    }
  }
`;

// A release as a product lists it; its game's DLC is what the product can include
export const PRODUCT_RELEASE_FIELDS = gql`
  fragment ProductReleaseFields on Release {
    id
    coverUrl
    platform {
      id
      slug
      name
    }
    edition {
      name
      game {
        id
        slug
        title
        coverUrl
        dlcs {
          id
          name
        }
      }
    }
  }
`;

export const COPY_FIELDS = gql`
  fragment CopyFields on Copy {
    id
    condition
    hasBox
    hasDisc
    hasManual
    hasExtras
    isSealed
    purchasePrice
    purchasedAt
    notes
    product {
      ...ProductCardFields
      releases {
        id
        coverUrl
      }
    }
  }
  ${PRODUCT_CARD_FIELDS}
`;

// The Game page: the game, its editions and releases, DLC and relations
export const GET_GAME_PAGE = gql`
  query GamePage($slug: String!) {
    game(slug: $slug) {
      id
      slug
      title
      description
      coverUrl
      developer
      publisher
      genre
      firstReleaseDate
      editions {
        id
        name
        isDefault
        includedDlcs {
          id
          name
        }
        releases {
          ...ReleaseFields
        }
      }
      dlcs {
        id
        name
        coverUrl
      }
      relations {
        id
        kind
        fromGame {
          id
          slug
          title
        }
        toGame {
          id
          slug
          title
        }
      }
    }
  }
  ${RELEASE_FIELDS}
`;

// A release's lists the viewer can see; the gating ones are what its trophy asks for.
// myTrophy costs a query per release, so it's only ever asked of this one.
export const GET_RELEASE_LISTS = gql`
  query ReleaseLists($id: ID!) {
    release(id: $id) {
      id
      myTrophy {
        id
        earnedAt
        run {
          id
        }
      }
      gatingAchievementSets {
        id
      }
      achievementSets {
        id
        title
        type
        visibility
        createdByMe
        achievements {
          id
          title
          description
          iconUrl
          tier
          earnedPercent
        }
      }
    }
  }
`;

// The viewer's runs of one game, with their ticks, most recently updated first
export const GET_GAME_RUNS = gql`
  query GameRuns($gameId: ID!) {
    myRuns(gameId: $gameId) {
      ...RunFields
      achievements {
        id
        earnedAt
        achievement {
          id
        }
      }
    }
  }
  ${RUN_FIELDS}
`;

// Its own query, so a tick that moves a trophy refetches only this
export const GET_GAME_HOLDERS = gql`
  query GameHolders($slug: String!) {
    game(slug: $slug) {
      id
      trophyHolders(first: 50) {
        id
        earnedAt
        user {
          id
          name
          avatarUrl
        }
      }
    }
  }
`;

// The DLC page: the DLC, its game, the releases it applies to and the lists the
// viewer can see. edition has run fields' shape, so the two don't overwrite each other.
export const GET_DLC_PAGE = gql`
  query DlcPage($id: ID!) {
    dlc(id: $id) {
      id
      name
      type
      description
      coverUrl
      game {
        id
        slug
        title
        coverUrl
        # Which releases are the default Edition's, for the default release
        editions {
          id
          isDefault
          releases {
            id
          }
        }
      }
      releases {
        ...ReleaseFields
        edition {
          name
          game {
            id
          }
        }
      }
      achievementSets {
        id
        title
        type
        visibility
        createdByMe
        releases {
          id
        }
        achievements {
          id
          title
          description
          iconUrl
          tier
          earnedPercent
        }
      }
    }
  }
  ${RELEASE_FIELDS}
`;

// The lists the selected release's trophy asks for, and the viewer's trophy for it.
// myTrophy costs a query per release, so it's only ever asked of this one.
export const GET_DLC_RELEASE = gql`
  query DlcRelease($id: ID!) {
    release(id: $id) {
      id
      myTrophy {
        id
        earnedAt
        run {
          id
        }
      }
      gatingAchievementSets {
        id
      }
    }
  }
`;

// All the viewer's runs, most recently updated first. The library and journal
// filter them here, so a status change moves a run without a refetch.
export const GET_MY_RUNS = gql`
  query MyRuns {
    myRuns {
      ...RunFields
    }
  }
  ${RUN_FIELDS}
`;

// Every platform can be a run's device; compatibleWith is what each one plays, and how
export const GET_RUN_DEVICES = gql`
  query RunDevices {
    platforms {
      id
      name
      compatibleWith {
        method
        note
        platform {
          id
        }
      }
    }
  }
`;

// The release a new run is for, when the dialog only has its id
export const GET_RUN_RELEASE = gql`
  query RunRelease($id: ID!) {
    release(id: $id) {
      id
      platform {
        id
        slug
        name
      }
      edition {
        name
        game {
          id
          title
        }
      }
    }
  }
`;

// Games to start a run of, by relevance to the typed title
export const GET_RUN_GAMES = gql`
  query RunGames($search: String!) {
    games(search: $search, first: 8) {
      edges {
        node {
          id
          title
          coverUrl
          releases {
            id
            platform {
              id
              slug
              name
            }
            edition {
              name
              game {
                id
                title
              }
            }
          }
        }
      }
    }
  }
`;

// The viewer's copies, newest first. The collection, the Game page, the product
// page and RunDialog all read this one list, so a copy write updates them all.
export const GET_MY_COPIES = gql`
  query MyCopies {
    myCollection {
      ...CopyFields
    }
  }
  ${COPY_FIELDS}
`;

// /products, and the add-a-copy search: products by name, a page at a time
export const GET_PRODUCTS = gql`
  query Products($search: String, $platformSlug: String, $first: Int = 48, $after: ID) {
    products(search: $search, platformSlug: $platformSlug, first: $first, after: $after) {
      ...ProductCardFields
      releases {
        id
        coverUrl
      }
    }
  }
  ${PRODUCT_CARD_FIELDS}
`;

// A barcode only finds a product already in the catalog
export const GET_PRODUCT_BY_BARCODE = gql`
  query ProductByBarcode($barcode: String!) {
    productByBarcode(barcode: $barcode) {
      ...ProductCardFields
      releases {
        id
        coverUrl
      }
    }
  }
  ${PRODUCT_CARD_FIELDS}
`;

// The product page; works signed out
export const GET_PRODUCT = gql`
  query Product($id: ID!) {
    product(id: $id) {
      ...ProductCardFields
      backImageUrl
      serial
      barcode
      releaseDate
      mediaCount
      contents
      createdBy {
        id
      }
      releases {
        ...ProductReleaseFields
      }
      includedDlcs {
        id
        name
        coverUrl
      }
    }
  }
  ${PRODUCT_CARD_FIELDS}
  ${PRODUCT_RELEASE_FIELDS}
`;

// The release a copy is added from: every product holding it (Release.products
// has no page cap), and what a new product of it starts with
export const GET_COPY_RELEASE = gql`
  query CopyRelease($id: ID!) {
    release(id: $id) {
      ...ProductReleaseFields
      products {
        ...ProductCardFields
        releases {
          id
          coverUrl
        }
      }
    }
  }
  ${PRODUCT_CARD_FIELDS}
  ${PRODUCT_RELEASE_FIELDS}
`;

// Games whose releases a product can hold, by relevance to the typed title
export const GET_PRODUCT_GAMES = gql`
  query ProductGames($search: String!) {
    games(search: $search, first: 8) {
      edges {
        node {
          id
          title
          coverUrl
          releases {
            ...ProductReleaseFields
          }
        }
      }
    }
  }
  ${PRODUCT_RELEASE_FIELDS}
`;

// What's on the viewer's buylist, for the add and remove buttons
export const GET_MY_BUYLIST_ENTRIES = gql`
  query MyBuylistEntries {
    myBuylist {
      id
      release {
        id
      }
      product {
        id
      }
    }
  }
`;

// User fragments
export const USER_FRAGMENT = gql`
  fragment UserFields on User {
    id
    email
    name
    role
    achievementCount
    trophyCount
    createdAt
    stats {
      goldCount
      silverCount
      bronzeCount
      completionRate
    }
  }
`;

// Queries
export const GET_GAMES = gql`
  query GetGames(
    $first: Int
    $after: String
    $search: String
    $platformSlug: String
    $orderBy: GameOrderBy
    $hasAchievements: Boolean
  ) {
    games(
      first: $first
      after: $after
      search: $search
      platformSlug: $platformSlug
      orderBy: $orderBy
      hasAchievements: $hasAchievements
    ) {
      edges {
        cursor
        node {
          ...GameCardFields
          achievementCount
        }
      }
      pageInfo {
        hasNextPage
        endCursor
      }
      totalCount
    }
  }
  ${GAME_CARD_FIELDS}
`;

// The catalog's platform filter: only platforms that have releases of their own
export const GET_CATALOG_PLATFORMS = gql`
  query CatalogPlatforms {
    platforms {
      id
      slug
      name
      hasReleases
    }
  }
`;

export const GET_ME = gql`
  query GetMe {
    me {
      ...UserFields
      avatarUrl
      gamesPlayedCount
    }
  }
  ${USER_FRAGMENT}
`;

// A release a run or Platinum is of. Same shape as RunFields' release, so the
// two never overwrite each other in the cache.
export const PLAYED_RELEASE_FIELDS = gql`
  fragment PlayedReleaseFields on Release {
    id
    coverUrl
    platform {
      id
      slug
      name
    }
    edition {
      name
      game {
        id
        slug
        title
        coverUrl
      }
    }
  }
`;

// The fields of a run anyone may see on a profile: no notes, copy or device
export const PROFILE_RUN_FIELDS = gql`
  fragment ProfileRunFields on Run {
    id
    status
    progress {
      ticked
      total
    }
    release {
      ...PlayedReleaseFields
    }
  }
  ${PLAYED_RELEASE_FIELDS}
`;

export const PROFILE_TROPHY_FIELDS = gql`
  fragment ProfileTrophyFields on Trophy {
    id
    earnedAt
    run {
      id
      progress {
        ticked
        total
      }
    }
    release {
      ...PlayedReleaseFields
    }
  }
  ${PLAYED_RELEASE_FIELDS}
`;

// The viewer's ticks across every run, for the dashboard's latest trophies.
// shortcut: no paged query of ticks exists, so this loads them all; add one if big libraries make the dashboard slow
export const GET_MY_RECENT_TICKS = gql`
  query MyRecentTicks {
    myRuns {
      id
      release {
        ...PlayedReleaseFields
      }
      achievements {
        id
        earnedAt
        achievement {
          id
          title
          description
          iconUrl
          tier
        }
      }
    }
  }
  ${PLAYED_RELEASE_FIELDS}
`;

export const GET_POPULAR_GAMES = gql`
  query GetPopularGames($limit: Int) {
    popularGames(limit: $limit) {
      ...GameCardFields
      achievementCount
    }
  }
  ${GAME_CARD_FIELDS}
`;

export const GET_MY_TROPHIES = gql`
  query GetMyTrophies($first: Int, $after: String) {
    myTrophies(first: $first, after: $after) {
      edges {
        cursor
        node {
          ...ProfileTrophyFields
        }
      }
      pageInfo {
        hasNextPage
        endCursor
      }
      totalCount
    }
  }
  ${PROFILE_TROPHY_FIELDS}
`;

// The games the viewer holds a Platinum for, to mark their covers on home
export const GET_MY_TROPHY_GAMES = gql`
  query MyTrophyGames($first: Int) {
    myTrophies(first: $first) {
      edges {
        node {
          id
          release {
            ...PlayedReleaseFields
          }
        }
      }
    }
  }
  ${PLAYED_RELEASE_FIELDS}
`;

// Public profile queries
// Bio, avatar, social links and the three pinned game lists
export const PROFILE_FRAGMENT = gql`
  fragment ProfileFields on User {
    id
    name
    bio
    avatarUrl
    linkShinyRadar
    shinyRadarUrl
    socialLinks {
      id
      network
      handle
      url
    }
    allTime: showcase(list: ALL_TIME) {
      id
      title
      slug
      coverUrl
    }
    platinums: showcase(list: PLATINUMS) {
      id
      title
      slug
      coverUrl
    }
    collection: showcase(list: COLLECTION) {
      id
      title
      slug
      coverUrl
    }
  }
`;

export const GET_MY_PROFILE = gql`
  query GetMyProfile {
    me {
      ...ProfileFields
    }
  }
  ${PROFILE_FRAGMENT}
`;

// The games of the viewer's copies: what "Collection favorites" may hold
export const GET_MY_COLLECTION_GAMES = gql`
  query MyCollectionGames {
    myCollection {
      id
      product {
        id
        releases {
          ...PlayedReleaseFields
        }
      }
    }
  }
  ${PLAYED_RELEASE_FIELDS}
`;

// Any catalog game by title, for "Favorite games of all time"
export const GET_GAME_AUTOCOMPLETE = gql`
  query GameAutocomplete($query: String!, $limit: Int) {
    autocompleteGames(query: $query, limit: $limit) {
      id
      slug
      title
      coverUrl
    }
  }
`;

export const GET_USER = gql`
  query GetUser($id: ID!) {
    user(id: $id) {
      ...ProfileFields
      isBlockedByMe
      createdAt
      trophyCount
      achievementCount
      gamesPlayedCount
      stats {
        goldCount
        silverCount
        bronzeCount
        completionRate
      }
    }
  }
  ${PROFILE_FRAGMENT}
`;

export const GET_USER_TROPHIES = gql`
  query GetUserTrophies($userId: ID!, $first: Int, $after: String) {
    userTrophies(userId: $userId, first: $first, after: $after) {
      edges {
        cursor
        node {
          ...ProfileTrophyFields
        }
      }
      pageInfo {
        hasNextPage
        endCursor
      }
      totalCount
    }
  }
  ${PROFILE_TROPHY_FIELDS}
`;

// A player's runs of one status, newest first. Public, so only ProfileRunFields
export const GET_USER_RUNS = gql`
  query GetUserRuns($userId: ID!, $status: RunStatus, $first: Int) {
    userRuns(userId: $userId, status: $status, first: $first) {
      ...ProfileRunFields
    }
  }
  ${PROFILE_RUN_FIELDS}
`;

// Leaderboard queries
export const GET_LEADERBOARD_BY_TROPHIES = gql`
  query GetLeaderboardByTrophies($limit: Int) {
    leaderboardByTrophies(limit: $limit) {
      rank
      userId
      userName
      value
      secondaryValue
    }
  }
`;

export const GET_LEADERBOARD_BY_ACHIEVEMENTS = gql`
  query GetLeaderboardByAchievements($limit: Int) {
    leaderboardByAchievements(limit: $limit) {
      rank
      userId
      userName
      value
      secondaryValue
    }
  }
`;

export const GET_LEADERBOARD_BY_GAMES = gql`
  query GetLeaderboardByGames($limit: Int) {
    leaderboardByGamesPlayed(limit: $limit) {
      rank
      userId
      userName
      value
      secondaryValue
    }
  }
`;

export const GET_FASTEST_COMPLETIONS = gql`
  query GetFastestCompletions($limit: Int) {
    fastestCompletions(limit: $limit) {
      rank
      userId
      userName
      gameSlug
      gameTitle
      releaseId
      completionTimeHours
      completedAt
    }
  }
`;

// Activity feed queries. An entry is a run's status change or an earned
// Platinum; every feed selects the same fields, so their shared entries agree.
export const ACTIVITY_ENTRY_FIELDS = gql`
  fragment ActivityEntryFields on ActivityEntry {
    id
    type
    userId
    userName
    gameSlug
    gameTitle
    coverUrl
    releaseId
    runStatus
    happenedAt
  }
`;

export const GET_ACTIVITY_FEED = gql`
  query GetActivityFeed($limit: Int) {
    activityFeed(limit: $limit) {
      ...ActivityEntryFields
    }
  }
  ${ACTIVITY_ENTRY_FIELDS}
`;

export const GET_RECENT_TROPHY_ACTIVITY = gql`
  query GetRecentTrophyActivity($limit: Int) {
    recentTrophyActivity(limit: $limit) {
      ...ActivityEntryFields
    }
  }
  ${ACTIVITY_ENTRY_FIELDS}
`;

export const GET_RECENT_RUN_ACTIVITY = gql`
  query GetRecentRunActivity($limit: Int) {
    recentRunActivity(limit: $limit) {
      ...ActivityEntryFields
    }
  }
  ${ACTIVITY_ENTRY_FIELDS}
`;

// A buylist item is a release (any copy of it will do) or one product.
// release has run fields' shape, so the two don't overwrite each other.
export const BUYLIST_ITEM_FRAGMENT = gql`
  fragment BuylistItemFields on BuylistItem {
    id
    priority
    targetPrice
    notes
    addedAt
    release {
      id
      coverUrl
      platform {
        id
        slug
        name
      }
      edition {
        name
        game {
          id
          slug
          title
          coverUrl
        }
      }
    }
    product {
      ...ProductCardFields
      releases {
        id
        coverUrl
      }
    }
  }
  ${PRODUCT_CARD_FIELDS}
`;

export const GET_MY_BUYLIST = gql`
  query GetMyBuylist($filter: BuylistFilterInput, $orderBy: BuylistOrderBy) {
    myBuylist(filter: $filter, orderBy: $orderBy) {
      ...BuylistItemFields
    }
  }
  ${BUYLIST_ITEM_FRAGMENT}
`;

export const GET_USER_BUYLIST = gql`
  query GetUserBuylist($userId: ID!, $filter: BuylistFilterInput, $orderBy: BuylistOrderBy) {
    userBuylist(userId: $userId, filter: $filter, orderBy: $orderBy) {
      ...BuylistItemFields
    }
  }
  ${BUYLIST_ITEM_FRAGMENT}
`;

// Whose public buylist it is
export const GET_BUYLIST_OWNER = gql`
  query BuylistOwner($id: ID!) {
    user(id: $id) {
      id
      name
    }
  }
`;

export const GET_BUYLIST_STATS = gql`
  query GetBuylistStats {
    buylistStats {
      totalItems
      totalTargetCost
      highPriorityCount
      mediumPriorityCount
      lowPriorityCount
      productCount
      releaseCount
    }
  }
`;

// Global search query
export const GLOBAL_SEARCH = gql`
  query GlobalSearch($query: String!, $limit: Int) {
    globalSearch(query: $query, limit: $limit) {
      items {
        id
        type
        title
        coverUrl
        subtitle
        gameSlug
      }
    }
  }
`;

// The viewer's sessions, newest day first, each on one of their runs
export const GET_MY_PLAY_JOURNAL = gql`
  query GetMyPlayJournal {
    myPlaySessions {
      id
      playedOn
      minutes
      notes
      run {
        id
        release {
          ...PlayedReleaseFields
        }
      }
    }
    myPlayStats {
      totalMinutes
      currentStreakDays
      thisWeekMinutes
    }
  }
  ${PLAYED_RELEASE_FIELDS}
`;


// The viewer's suspension, for the banner
export const GET_MY_SUSPENSION = gql`
  query GetMySuspension {
    me {
      id
      suspendedAt
      suspensionReason
    }
  }
`;

export const GET_MY_BLOCKED_USERS = gql`
  query GetMyBlockedUsers {
    myBlockedUsers {
      id
      name
      avatarUrl
    }
  }
`;

// When the signed-in user last synced each platform, and their linked PlayStation and RetroAchievements accounts, for Connected accounts
export const GET_MY_SYNC_TIMES = gql`
  query MySyncTimes {
    me {
      id
      steamSyncedAt
      xboxSyncedAt
      playStationSyncedAt
      playStationOnlineId
      retroAchievementsSyncedAt
      retroAchievementsUsername
    }
  }
`;

// Xbox and PlayStation previews share one game shape
const CONSOLE_SYNC_GAME_FIELDS = `
  id
  name
  lastPlayedAt
  earned
  total
  synced
  playedSinceSync
  release {
    id
    coverUrl
    edition {
      game {
        id
        coverUrl
      }
    }
  }
`;

// PlayStation sync: the linked account's PS5, PS4, PS3 and Vita titles
// matched to releases, read with our own PlayStation account and cached for
// 15 minutes; syncPlayStationGames only accepts those ids.
export const GET_PLAYSTATION_SYNC_PREVIEW = gql`
  query PlayStationSyncPreview {
    playStationSyncPreview {
      status
      games {
        ${CONSOLE_SYNC_GAME_FIELDS}
      }
      unmatched {
        id
        name
      }
    }
  }
`;

// RetroAchievements sync: the linked account's started games that have a set,
// matched to releases, read with the person's own web API key and cached for
// 15 minutes; syncRetroAchievementsGames only accepts those ids.
export const GET_RETROACHIEVEMENTS_SYNC_PREVIEW = gql`
  query RetroAchievementsSyncPreview {
    retroAchievementsSyncPreview {
      status
      games {
        ${CONSOLE_SYNC_GAME_FIELDS}
      }
      unmatched {
        id
        name
      }
    }
  }
`;

// Xbox sync: the user's played Xbox games matched to releases. The server
// reads them with an Xbox token from the last Xbox sign-in (kept an hour) and
// caches the matches for 15 minutes; syncXboxGames only accepts those ids.
export const GET_XBOX_SYNC_PREVIEW = gql`
  query XboxSyncPreview {
    xboxSyncPreview {
      status
      games {
        ${CONSOLE_SYNC_GAME_FIELDS}
      }
      unmatched {
        id
        name
      }
    }
  }
`;

// Steam sync: the user's Steam games matched to PC releases. The server reads
// ownership from Steam and caches it for 15 minutes; syncSteamGames only
// accepts app ids from that cache.
export const GET_STEAM_SYNC_PREVIEW = gql`
  query SteamSyncPreview {
    steamSyncPreview {
      status
      games {
        appId
        name
        playtimeMinutes
        lastPlayedAt
        synced
        playedSinceSync
        release {
          id
          coverUrl
          edition {
            game {
              id
              coverUrl
            }
          }
        }
      }
      unmatched {
        appId
        name
      }
    }
  }
`;
