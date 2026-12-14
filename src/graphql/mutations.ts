import { gql } from "@apollo/client";
import { COPY_FIELDS, PROFILE_FRAGMENT, RUN_FIELDS } from "./queries";

// A tick on a run. The answer carries the run as it now is and the user's
// trophy for its release, which the tick can place, move or take.
export const SET_RUN_ACHIEVEMENT = gql`
  mutation SetRunAchievement($runId: ID!, $achievementId: ID!, $earned: Boolean!) {
    setRunAchievement(runId: $runId, achievementId: $achievementId, earned: $earned) {
      success
      run {
        ...RunFields
        achievements {
          id
          earnedAt
          achievement {
            id
          }
        }
      }
      trophy {
        id
        earnedAt
        release {
          id
        }
        run {
          id
        }
      }
      error {
        code
        message
        field
      }
    }
  }
  ${RUN_FIELDS}
`;

// Game status / library mutations
export const CREATE_RUN = gql`
  mutation CreateRun($input: CreateRunInput!) {
    createRun(input: $input) {
      success
      run {
        ...RunFields
        achievements {
          id
          earnedAt
          achievement {
            id
          }
        }
      }
      error {
        code
        message
        field
      }
    }
  }
  ${RUN_FIELDS}
`;

// A run's status, device and the rest; its release never changes
export const UPDATE_RUN = gql`
  mutation UpdateRun($id: ID!, $input: UpdateRunInput!) {
    updateRun(id: $id, input: $input) {
      success
      run {
        ...RunFields
      }
      error {
        code
        message
        field
      }
    }
  }
  ${RUN_FIELDS}
`;

export const DELETE_RUN = gql`
  mutation DeleteRun($id: ID!) {
    deleteRun(id: $id) {
      success
      error {
        code
        message
        field
      }
    }
  }
`;

// Collection mutations: each answers with the copy as it now is
export const ADD_COPY = gql`
  mutation AddCopy($input: AddCopyInput!) {
    addCopy(input: $input) {
      success
      copy {
        ...CopyFields
      }
      error {
        code
        message
        field
      }
    }
  }
  ${COPY_FIELDS}
`;

export const UPDATE_COPY = gql`
  mutation UpdateCopy($id: ID!, $input: UpdateCopyInput!) {
    updateCopy(id: $id, input: $input) {
      success
      copy {
        ...CopyFields
      }
      error {
        code
        message
        field
      }
    }
  }
  ${COPY_FIELDS}
`;

export const REMOVE_COPY = gql`
  mutation RemoveCopy($id: ID!) {
    removeCopy(id: $id) {
      success
      error {
        code
        message
        field
      }
    }
  }
`;

// Product mutations answer with the product's id only
export const CREATE_PRODUCT = gql`
  mutation CreateProduct($input: CreateProductInput!) {
    createProduct(input: $input) {
      success
      id
      error {
        code
        message
        field
      }
    }
  }
`;

export const UPDATE_PRODUCT = gql`
  mutation UpdateProduct($id: ID!, $input: UpdateProductInput!) {
    updateProduct(id: $id, input: $input) {
      success
      id
      error {
        code
        message
        field
      }
    }
  }
`;

// path is an uploaded file under "<productId>/" in the product-images bucket; null removes the side
export const SET_PRODUCT_IMAGE = gql`
  mutation SetProductImage($productId: ID!, $side: ProductImageSide!, $path: String) {
    setProductImage(productId: $productId, side: $side, path: $path) {
      success
      error {
        code
        message
        field
      }
    }
  }
`;

// Buylist mutations
export const ADD_TO_BUYLIST = gql`
  mutation AddToBuylist($input: AddToBuylistInput!) {
    addToBuylist(input: $input) {
      success
      item {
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

export const REMOVE_FROM_BUYLIST = gql`
  mutation RemoveFromBuylist($id: ID!) {
    removeFromBuylist(id: $id) {
      success
      error {
        code
        message
        field
      }
    }
  }
`;

export const LOG_PLAY_SESSION = gql`
  mutation LogPlaySession($input: LogPlaySessionInput!) {
    logPlaySession(input: $input) {
      success
      error {
        message
      }
    }
  }
`;

// The run stays; null clears the notes
export const UPDATE_PLAY_SESSION = gql`
  mutation UpdatePlaySession($id: ID!, $input: UpdatePlaySessionInput!) {
    updatePlaySession(id: $id, input: $input) {
      success
      error {
        message
      }
    }
  }
`;

export const DELETE_PLAY_SESSION = gql`
  mutation DeletePlaySession($id: ID!) {
    deletePlaySession(id: $id) {
      success
      error {
        message
      }
    }
  }
`;


export const DELETE_MY_ACCOUNT = gql`
  mutation DeleteMyAccount {
    deleteMyAccount {
      success
      error {
        message
      }
    }
  }
`;

export const UPDATE_MY_PROFILE = gql`
  mutation UpdateMyProfile($input: UpdateMyProfileInput!) {
    updateMyProfile(input: $input) {
      success
      error {
        message
        field
      }
      user {
        ...ProfileFields
      }
    }
  }
  ${PROFILE_FRAGMENT}
`;

export const SET_PROFILE_SHOWCASE = gql`
  mutation SetProfileShowcase($list: ShowcaseList!, $gameIds: [ID!]!) {
    setProfileShowcase(list: $list, gameIds: $gameIds) {
      success
      error {
        message
      }
      user {
        ...ProfileFields
      }
    }
  }
  ${PROFILE_FRAGMENT}
`;

export const REPORT_CONTENT = gql`
  mutation ReportContent($input: ReportContentInput!) {
    reportContent(input: $input) {
      success
      error {
        code
        message
        field
      }
    }
  }
`;

export const BLOCK_USER = gql`
  mutation BlockUser($userId: ID!) {
    blockUser(userId: $userId) {
      success
      error {
        message
      }
    }
  }
`;

export const UNBLOCK_USER = gql`
  mutation UnblockUser($userId: ID!) {
    unblockUser(userId: $userId) {
      success
      error {
        message
      }
    }
  }
`;

// 1 to 10 app ids per call, all from the latest steamSyncPreview
export const SYNC_STEAM_GAMES = gql`
  mutation SyncSteamGames($appIds: [Int!]!) {
    syncSteamGames(appIds: $appIds) {
      success
      error {
        code
        message
        field
      }
      games {
        appId
        runId
        ticked
        trophyEarned
        error
      }
    }
  }
`;

// Xbox and PlayStation sync answer with the same result
const SYNC_RESULT_FIELDS = `
  success
  error {
    code
    message
    field
  }
  games {
    id
    runId
    ticked
    trophyEarned
    error
  }
`;

// 1 to 10 title ids per call, all from the latest xboxSyncPreview
export const SYNC_XBOX_GAMES = gql`
  mutation SyncXboxGames($ids: [String!]!) {
    syncXboxGames(ids: $ids) {
      ${SYNC_RESULT_FIELDS}
    }
  }
`;

// 1 to 10 title ids per call, all from the latest playStationSyncPreview
export const SYNC_PLAYSTATION_GAMES = gql`
  mutation SyncPlayStationGames($ids: [String!]!) {
    syncPlayStationGames(ids: $ids) {
      ${SYNC_RESULT_FIELDS}
    }
  }
`;

// Linking: a code for the About Me, then a check that it's there
export const START_PLAYSTATION_LINK = gql`
  mutation StartPlayStationLink($onlineId: String!) {
    startPlayStationLink(onlineId: $onlineId) {
      success
      code
      onlineId
      error {
        code
        message
        field
      }
    }
  }
`;

export const VERIFY_PLAYSTATION_LINK = gql`
  mutation VerifyPlayStationLink {
    verifyPlayStationLink {
      success
      error {
        code
        message
        field
      }
    }
  }
`;

export const UNLINK_PLAYSTATION = gql`
  mutation UnlinkPlayStation {
    unlinkPlayStation {
      success
      error {
        code
        message
        field
      }
    }
  }
`;

// 1 to 10 game ids per call, all from the latest retroAchievementsSyncPreview
export const SYNC_RETROACHIEVEMENTS_GAMES = gql`
  mutation SyncRetroAchievementsGames($ids: [String!]!) {
    syncRetroAchievementsGames(ids: $ids) {
      ${SYNC_RESULT_FIELDS}
    }
  }
`;

// Linking: a code for the Motto, then a check that it's there
export const START_RETROACHIEVEMENTS_LINK = gql`
  mutation StartRetroAchievementsLink($username: String!) {
    startRetroAchievementsLink(username: $username) {
      success
      code
      username
      error {
        code
        message
        field
      }
    }
  }
`;

export const VERIFY_RETROACHIEVEMENTS_LINK = gql`
  mutation VerifyRetroAchievementsLink {
    verifyRetroAchievementsLink {
      success
      error {
        code
        message
        field
      }
    }
  }
`;

export const UNLINK_RETROACHIEVEMENTS = gql`
  mutation UnlinkRetroAchievements {
    unlinkRetroAchievements {
      success
      error {
        code
        message
        field
      }
    }
  }
`;
