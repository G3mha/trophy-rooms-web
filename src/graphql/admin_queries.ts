import { gql } from "@apollo/client";
import {
  ACHIEVEMENT_SET_FRAGMENT,
  ACHIEVEMENT_FRAGMENT,
  USER_FRAGMENT,
} from "./queries";

// DLC fragments
export const DLC_FRAGMENT = gql`
  fragment DLCFields on DLC {
    id
    name
    slug
    type
    description
    coverUrl
    effectiveCoverUrl
    releaseDate
    price
    gameFamilyId
    gameFamily {
      id
      title
      slug
    }
    platforms {
      id
      name
      slug
    }
    achievementSetCount
    createdAt
    updatedAt
  }
`;

// Bundle fragments
export const BUNDLE_FRAGMENT = gql`
  fragment BundleFields on Bundle {
    id
    name
    slug
    type
    description
    coverUrl
    releaseDate
    price
    platforms {
      id
      name
    }
    gameCount: gameFamilyCount
    dlcCount
    games: gameFamilies {
      id
      title
      gameFamilyId: id
      coverUrl
      type
    }
    dlcs {
      id
      name
      game: gameFamily {
        id
        title
        slug
      }
    }
    createdAt
    updatedAt
  }
`;

// Queries
// The platforms page: every platform, with its launch dates and what it plays
export const GET_PLATFORMS = gql`
  query AdminPlatforms {
    platforms {
      id
      name
      slug
      kind
      hasReleases
      description
      consolePictureUrl
      launchDates {
        id
        region
        date
      }
      compatibleWith {
        method
        note
        platform {
          id
          name
        }
      }
    }
  }
`;

// The games table, a page at a time: A to Z, or by relevance to a search
export const GET_GAMES_ADMIN = gql`
  query AdminGames($search: String, $orderBy: GameOrderBy, $first: Int = 30, $after: String) {
    games(search: $search, orderBy: $orderBy, first: $first, after: $after) {
      edges {
        node {
          id
          slug
          title
          type
          coverUrl
          releases {
            id
            platform {
              id
              name
            }
          }
        }
      }
      pageInfo {
        hasNextPage
        endCursor
      }
      totalCount
    }
  }
`;

// One game as admin edits it: details, editions with their releases and
// dates, DLC and relations. The DLC, trophy list and game forms read it too.
export const GET_ADMIN_GAME = gql`
  query AdminGame($id: ID!) {
    game(id: $id) {
      id
      slug
      title
      type
      description
      coverUrl
      developer
      publisher
      genre
      firstReleaseDate
      editions {
        id
        name
        description
        isDefault
        includedDlcs {
          id
        }
        releases {
          id
          coverUrl
          description
          platform {
            id
            name
          }
          releaseDates {
            region
            date
          }
        }
      }
      dlcs {
        id
        name
        slug
        type
        description
        coverUrl
        releases {
          id
        }
      }
      relations {
        id
        kind
        fromGame {
          id
          title
        }
        toGame {
          id
          title
        }
      }
    }
  }
`;

// The admin game picker: games by relevance to the typed title
export const GET_ADMIN_GAME_SEARCH = gql`
  query AdminGameSearch($search: String!) {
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
              name
            }
          }
        }
      }
    }
  }
`;

// Game Families query with offset-based pagination
export const GET_GAME_FAMILIES = gql`
  query GetGameFamilies($page: Int, $pageSize: Int, $search: String) {
    gameFamiliesPage(page: $page, pageSize: $pageSize, filter: { search: $search }) {
      items {
        id
        title
        slug
        description
        coverUrl
        type
        platforms {
          id
          name
          slug
        }
        achievementSetCount
        gameCount
      }
      totalCount
      page
      pageSize
      totalPages
    }
  }
`;

export const GET_ACHIEVEMENT_SETS_ADMIN = gql`
  query GetAchievementSetsAdmin($gameFamilyId: ID, $type: AchievementSetType, $visibility: AchievementSetVisibility) {
    achievementSets(gameFamilyId: $gameFamilyId, type: $type, visibility: $visibility) {
      ...AchievementSetFields
    }
  }
  ${ACHIEVEMENT_SET_FRAGMENT}
`;

export const GET_ACHIEVEMENTS_ADMIN = gql`
  query GetAchievementsAdmin($first: Int, $after: String, $filter: AchievementsFilterInput, $orderBy: AchievementOrderBy) {
    achievements(first: $first, after: $after, filter: $filter, orderBy: $orderBy) {
      edges {
        cursor
        node {
          ...AchievementFields
        }
      }
      pageInfo {
        hasNextPage
        endCursor
      }
      totalCount
    }
  }
  ${ACHIEVEMENT_FRAGMENT}
`;

export const GET_USERS_ADMIN = gql`
  query GetUsersAdmin($first: Int, $after: String, $search: String) {
    users(first: $first, after: $after, search: $search) {
      edges {
        cursor
        node {
          ...UserFields
          createdAt
        }
      }
      pageInfo {
        hasNextPage
        endCursor
      }
      totalCount
    }
  }
  ${USER_FRAGMENT}
`;

// DLC queries
export const GET_DLCS = gql`
  query GetDLCs($gameFamilyId: ID!) {
    dlcs(gameFamilyId: $gameFamilyId) {
      ...DLCFields
    }
  }
  ${DLC_FRAGMENT}
`;

// Bundle queries
export const GET_BUNDLES = gql`
  query GetBundles($type: BundleType) {
    bundles(type: $type) {
      ...BundleFields
    }
  }
  ${BUNDLE_FRAGMENT}
`;

