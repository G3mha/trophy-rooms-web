import { gql } from "@apollo/client";

// What every catalog write answers: the row's id, or why it was refused
const CATALOG_RESULT = gql`
  fragment CatalogResult on CatalogMutationResult {
    success
    id
    error {
      message
    }
  }
`;

export const CREATE_PLATFORM = gql`
  mutation CreatePlatform($input: CreatePlatformInput!) {
    createPlatform(input: $input) {
      ...CatalogResult
    }
  }
  ${CATALOG_RESULT}
`;

export const UPDATE_PLATFORM = gql`
  mutation UpdatePlatform($id: ID!, $input: UpdatePlatformInput!) {
    updatePlatform(id: $id, input: $input) {
      ...CatalogResult
    }
  }
  ${CATALOG_RESULT}
`;

export const DELETE_PLATFORM = gql`
  mutation DeletePlatform($id: ID!) {
    deletePlatform(id: $id) {
      ...CatalogResult
    }
  }
  ${CATALOG_RESULT}
`;

export const CREATE_PLATFORM_RELEASE = gql`
  mutation CreatePlatformRelease($input: CreatePlatformReleaseInput!) {
    createPlatformRelease(input: $input) {
      ...CatalogResult
    }
  }
  ${CATALOG_RESULT}
`;

export const UPDATE_PLATFORM_RELEASE = gql`
  mutation UpdatePlatformRelease($id: ID!, $input: UpdatePlatformReleaseInput!) {
    updatePlatformRelease(id: $id, input: $input) {
      ...CatalogResult
    }
  }
  ${CATALOG_RESULT}
`;

export const DELETE_PLATFORM_RELEASE = gql`
  mutation DeletePlatformRelease($id: ID!) {
    deletePlatformRelease(id: $id) {
      ...CatalogResult
    }
  }
  ${CATALOG_RESULT}
`;

export const SET_COMPATIBILITY = gql`
  mutation SetCompatibility($deviceId: ID!, $playsId: ID!, $method: PlayMethod!, $note: String) {
    setCompatibility(deviceId: $deviceId, playsId: $playsId, method: $method, note: $note) {
      ...CatalogResult
    }
  }
  ${CATALOG_RESULT}
`;

export const CREATE_GAME = gql`
  mutation CreateGame($input: CreateGameInput!) {
    createGame(input: $input) {
      ...CatalogResult
    }
  }
  ${CATALOG_RESULT}
`;

export const UPDATE_GAME = gql`
  mutation UpdateGame($id: ID!, $input: UpdateGameInput!) {
    updateGame(id: $id, input: $input) {
      ...CatalogResult
    }
  }
  ${CATALOG_RESULT}
`;

export const DELETE_GAME = gql`
  mutation DeleteGame($id: ID!) {
    deleteGame(id: $id) {
      ...CatalogResult
    }
  }
  ${CATALOG_RESULT}
`;

export const RELATE_GAMES = gql`
  mutation RelateGames($from: ID!, $kind: GameRelationKind!, $to: ID!) {
    relateGames(from: $from, kind: $kind, to: $to) {
      ...CatalogResult
    }
  }
  ${CATALOG_RESULT}
`;

export const CREATE_EDITION = gql`
  mutation CreateEdition($input: CreateEditionInput!) {
    createEdition(input: $input) {
      ...CatalogResult
    }
  }
  ${CATALOG_RESULT}
`;

export const UPDATE_EDITION = gql`
  mutation UpdateEdition($id: ID!, $input: UpdateEditionInput!) {
    updateEdition(id: $id, input: $input) {
      ...CatalogResult
    }
  }
  ${CATALOG_RESULT}
`;

export const DELETE_EDITION = gql`
  mutation DeleteEdition($id: ID!) {
    deleteEdition(id: $id) {
      ...CatalogResult
    }
  }
  ${CATALOG_RESULT}
`;

export const CREATE_RELEASE = gql`
  mutation CreateRelease($input: CreateReleaseInput!) {
    createRelease(input: $input) {
      ...CatalogResult
    }
  }
  ${CATALOG_RESULT}
`;

export const UPDATE_RELEASE = gql`
  mutation UpdateRelease($id: ID!, $input: UpdateReleaseInput!) {
    updateRelease(id: $id, input: $input) {
      ...CatalogResult
    }
  }
  ${CATALOG_RESULT}
`;

export const SET_RELEASE_DATE = gql`
  mutation SetReleaseDate($releaseId: ID!, $region: Region!, $date: DateTime!) {
    setReleaseDate(releaseId: $releaseId, region: $region, date: $date) {
      ...CatalogResult
    }
  }
  ${CATALOG_RESULT}
`;

export const DELETE_RELEASE = gql`
  mutation DeleteRelease($id: ID!) {
    deleteRelease(id: $id) {
      ...CatalogResult
    }
  }
  ${CATALOG_RESULT}
`;

export const CREATE_DLC = gql`
  mutation CreateDlc($input: CreateDlcInput!) {
    createDlc(input: $input) {
      ...CatalogResult
    }
  }
  ${CATALOG_RESULT}
`;

export const UPDATE_DLC = gql`
  mutation UpdateDlc($id: ID!, $input: UpdateDlcInput!) {
    updateDlc(id: $id, input: $input) {
      ...CatalogResult
    }
  }
  ${CATALOG_RESULT}
`;

export const DELETE_DLC = gql`
  mutation DeleteDlc($id: ID!) {
    deleteDlc(id: $id) {
      ...CatalogResult
    }
  }
  ${CATALOG_RESULT}
`;

export const CREATE_ACHIEVEMENT_SET = gql`
  mutation CreateAchievementSet($input: CreateAchievementSetInput!) {
    createAchievementSet(input: $input) {
      ...CatalogResult
    }
  }
  ${CATALOG_RESULT}
`;

export const UPDATE_ACHIEVEMENT_SET = gql`
  mutation UpdateAchievementSet($id: ID!, $input: UpdateAchievementSetInput!) {
    updateAchievementSet(id: $id, input: $input) {
      ...CatalogResult
    }
  }
  ${CATALOG_RESULT}
`;

export const DELETE_ACHIEVEMENT_SET = gql`
  mutation DeleteAchievementSet($id: ID!) {
    deleteAchievementSet(id: $id) {
      ...CatalogResult
    }
  }
  ${CATALOG_RESULT}
`;

export const CREATE_ACHIEVEMENT = gql`
  mutation CreateAchievement($input: CreateAchievementInput!) {
    createAchievement(input: $input) {
      ...CatalogResult
    }
  }
  ${CATALOG_RESULT}
`;

export const UPDATE_ACHIEVEMENT = gql`
  mutation UpdateAchievement($id: ID!, $input: UpdateAchievementInput!) {
    updateAchievement(id: $id, input: $input) {
      ...CatalogResult
    }
  }
  ${CATALOG_RESULT}
`;

export const DELETE_ACHIEVEMENT = gql`
  mutation DeleteAchievement($id: ID!) {
    deleteAchievement(id: $id) {
      ...CatalogResult
    }
  }
  ${CATALOG_RESULT}
`;

// The answer's role updates the cached user, so the list needs no refetch
export const SET_USER_ROLE = gql`
  mutation SetUserRole($userId: ID!, $role: UserRole!) {
    setUserRole(userId: $userId, role: $role) {
      success
      user {
        id
        role
      }
      error {
        message
      }
    }
  }
`;

// Admins only. A product with copies or buylist items is refused: merge it instead.
export const DELETE_PRODUCT = gql`
  mutation DeleteProduct($id: ID!) {
    deleteProduct(id: $id) {
      ...CatalogResult
    }
  }
  ${CATALOG_RESULT}
`;

// Admins only. mergeId's copies, buylist items, releases and DLC move to keepId, then mergeId goes.
export const MERGE_PRODUCTS = gql`
  mutation MergeProducts($keepId: ID!, $mergeId: ID!) {
    mergeProducts(keepId: $keepId, mergeId: $mergeId) {
      ...CatalogResult
    }
  }
  ${CATALOG_RESULT}
`;

// An action on a reported item; it closes the item's open reports
export const MODERATE = gql`
  mutation Moderate($input: ModerateInput!) {
    moderate(input: $input) {
      success
      error {
        code
        message
      }
    }
  }
`;

export const SUSPEND_USER = gql`
  mutation SuspendUser($userId: ID!, $reason: String) {
    suspendUser(userId: $userId, reason: $reason) {
      success
      error {
        message
      }
    }
  }
`;

export const UNSUSPEND_USER = gql`
  mutation UnsuspendUser($userId: ID!) {
    unsuspendUser(userId: $userId) {
      success
      error {
        message
      }
    }
  }
`;
