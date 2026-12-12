import { gql } from "@apollo/client";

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
        # Only its own links, what updateDlc's releaseIds writes; DLC.releases adds editions' and lists'
        soldForReleases {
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

// Trophy lists, a page at a time, A to Z: all of them, one game's, or by title.
// Trusted users and admins see private ones too.
export const GET_ACHIEVEMENT_SETS_ADMIN = gql`
  query AdminLists($gameId: ID, $search: String, $first: Int = 50, $after: ID) {
    achievementSets(gameId: $gameId, search: $search, first: $first, after: $after) {
      id
      title
      type
      visibility
      achievementCount
      game {
        id
        title
      }
      dlc {
        id
        name
      }
      releases {
        id
      }
    }
  }
`;

// One game's trophy lists with every trophy in them
export const GET_ADMIN_GAME_TROPHIES = gql`
  query AdminGameTrophies($id: ID!) {
    game(id: $id) {
      id
      title
      achievementSets {
        id
        title
        achievements {
          id
          title
          description
          iconUrl
          tier
        }
      }
    }
  }
`;

// Users, newest first, a page at a time; admins only
export const GET_USERS_ADMIN = gql`
  query AdminUsers($search: String, $first: Int = 30, $after: String) {
    users(search: $search, first: $first, after: $after) {
      edges {
        node {
          id
          name
          email
          role
          createdAt
          suspendedAt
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


export const GET_OPEN_REPORT_COUNT = gql`
  query AdminOpenReportCount {
    openReportCount
  }
`;

// Items with open reports, newest report first; admins only
export const GET_REPORT_QUEUE = gql`
  query AdminReportQueue {
    reportQueue {
      target
      targetId
      title
      imageUrl
      gameSlug
      ownerId
      ownerSuspended
      count
      reasons
      latestAt
    }
  }
`;

export const GET_REPORTS_FOR = gql`
  query AdminReportsFor($target: ReportTarget!, $targetId: ID!) {
    reportsFor(target: $target, targetId: $targetId) {
      id
      reason
      details
      createdAt
      reporter {
        id
        name
      }
    }
  }
`;

// A report's owner is a person, so the Suspend button can name them
export const GET_REPORT_OWNER = gql`
  query AdminReportOwner($id: ID!) {
    user(id: $id) {
      id
      name
    }
  }
`;
