import { gql } from "@apollo/client";
import { DLC_FRAGMENT, BUNDLE_FRAGMENT } from "./admin_queries";
import {
  ACHIEVEMENT_SET_FRAGMENT,
  ACHIEVEMENT_FRAGMENT,
  USER_FRAGMENT,
} from "./queries";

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

export const CREATE_ACHIEVEMENT_SET = gql`
  mutation CreateAchievementSet($input: CreateAchievementSetInput!) {
    createAchievementSet(input: $input) {
      success
      achievementSet {
        ...AchievementSetFields
      }
      error {
        code
        message
        field
      }
    }
  }
  ${ACHIEVEMENT_SET_FRAGMENT}
`;

export const UPDATE_ACHIEVEMENT_SET = gql`
  mutation UpdateAchievementSet($id: ID!, $input: UpdateAchievementSetInput!) {
    updateAchievementSet(id: $id, input: $input) {
      success
      achievementSet {
        ...AchievementSetFields
      }
      error {
        code
        message
        field
      }
    }
  }
  ${ACHIEVEMENT_SET_FRAGMENT}
`;

export const DELETE_ACHIEVEMENT_SET = gql`
  mutation DeleteAchievementSet($id: ID!) {
    deleteAchievementSet(id: $id) {
      success
      achievementSet {
        id
      }
      error {
        code
        message
        field
      }
    }
  }
`;

export const SET_ACHIEVEMENT_SET_TYPE = gql`
  mutation SetAchievementSetType($id: ID!, $type: AchievementSetType!) {
    setAchievementSetType(id: $id, type: $type) {
      success
      achievementSet {
        ...AchievementSetFields
      }
      error {
        code
        message
        field
      }
    }
  }
  ${ACHIEVEMENT_SET_FRAGMENT}
`;

export const CREATE_ACHIEVEMENT = gql`
  mutation CreateAchievement($input: CreateAchievementInput!) {
    createAchievement(input: $input) {
      success
      achievement {
        ...AchievementFields
      }
      error {
        code
        message
        field
      }
    }
  }
  ${ACHIEVEMENT_FRAGMENT}
`;

export const UPDATE_ACHIEVEMENT = gql`
  mutation UpdateAchievement($id: ID!, $input: UpdateAchievementInput!) {
    updateAchievement(id: $id, input: $input) {
      success
      achievement {
        ...AchievementFields
      }
      error {
        code
        message
        field
      }
    }
  }
  ${ACHIEVEMENT_FRAGMENT}
`;

export const DELETE_ACHIEVEMENT = gql`
  mutation DeleteAchievement($id: ID!) {
    deleteAchievement(id: $id) {
      success
      achievement {
        id
      }
      error {
        code
        message
        field
      }
    }
  }
`;

export const SET_USER_ROLE = gql`
  mutation SetUserRole($userId: ID!, $role: UserRole!) {
    setUserRole(userId: $userId, role: $role) {
      success
      user {
        ...UserFields
      }
      error {
        code
        message
        field
      }
    }
  }
  ${USER_FRAGMENT}
`;

export const BULK_CREATE_ACHIEVEMENTS = gql`
  mutation BulkCreateAchievements($achievementSetId: ID!, $achievements: [BulkAchievementInput!]!) {
    bulkCreateAchievements(achievementSetId: $achievementSetId, achievements: $achievements) {
      success
      createdCount
      skippedCount
      error {
        code
        message
        field
      }
    }
  }
`;

export const BULK_DELETE_ACHIEVEMENT_SETS = gql`
  mutation BulkDeleteAchievementSets($ids: [ID!]!) {
    bulkDeleteAchievementSets(ids: $ids) {
      success
      deletedCount
      error {
        code
        message
        field
      }
    }
  }
`;

export const BULK_DELETE_ACHIEVEMENTS = gql`
  mutation BulkDeleteAchievements($ids: [ID!]!) {
    bulkDeleteAchievements(ids: $ids) {
      success
      deletedCount
      error {
        code
        message
        field
      }
    }
  }
`;

// DLC mutations
export const CREATE_DLC = gql`
  mutation CreateDLC($input: CreateDLCInput!) {
    createDLC(input: $input) {
      success
      dlc {
        ...DLCFields
      }
      error {
        code
        message
        field
      }
    }
  }
  ${DLC_FRAGMENT}
`;

export const UPDATE_DLC = gql`
  mutation UpdateDLC($id: ID!, $input: UpdateDLCInput!) {
    updateDLC(id: $id, input: $input) {
      success
      dlc {
        ...DLCFields
      }
      error {
        code
        message
        field
      }
    }
  }
  ${DLC_FRAGMENT}
`;

export const DELETE_DLC = gql`
  mutation DeleteDLC($id: ID!) {
    deleteDLC(id: $id) {
      success
      deletedId
      error {
        code
        message
        field
      }
    }
  }
`;

export const BULK_DELETE_DLCS = gql`
  mutation BulkDeleteDLCs($ids: [ID!]!) {
    bulkDeleteDLCs(ids: $ids) {
      success
      deletedCount
      error {
        code
        message
        field
      }
    }
  }
`;

// Bundle mutations
export const CREATE_BUNDLE = gql`
  mutation CreateBundle($input: CreateBundleInput!) {
    createBundle(input: $input) {
      success
      bundle {
        ...BundleFields
      }
      error {
        code
        message
        field
      }
    }
  }
  ${BUNDLE_FRAGMENT}
`;

export const UPDATE_BUNDLE = gql`
  mutation UpdateBundle($id: ID!, $input: UpdateBundleInput!) {
    updateBundle(id: $id, input: $input) {
      success
      bundle {
        ...BundleFields
      }
      error {
        code
        message
        field
      }
    }
  }
  ${BUNDLE_FRAGMENT}
`;

export const DELETE_BUNDLE = gql`
  mutation DeleteBundle($id: ID!) {
    deleteBundle(id: $id) {
      success
      deletedId
      error {
        code
        message
        field
      }
    }
  }
`;

export const BULK_DELETE_BUNDLES = gql`
  mutation BulkDeleteBundles($ids: [ID!]!) {
    bulkDeleteBundles(ids: $ids) {
      success
      deletedCount
      error {
        code
        message
        field
      }
    }
  }
`;

