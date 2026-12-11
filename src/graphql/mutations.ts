import { gql } from "@apollo/client";
import { PROFILE_FRAGMENT, RUN_FIELDS } from "./queries";

// Game mutations
export const CREATE_GAME_FAMILY = gql`
  mutation CreateGameFamily($input: CreateGameFamilyInput!) {
    createGameFamily(input: $input) {
      success
      gameFamilyId
      error {
        code
        message
        field
      }
    }
  }
`;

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

// User achievement mutations
export const MARK_ACHIEVEMENT_COMPLETE = gql`
  mutation MarkAchievementComplete($achievementId: ID!) {
    markAchievementComplete(achievementId: $achievementId) {
      success
      userAchievement {
        id
        createdAt
        achievement {
          id
          title
          isCompleted
          earnedAt
          earnedPercent
        }
      }
      error {
        code
        message
        field
      }
    }
  }
`;

export const UNMARK_ACHIEVEMENT_COMPLETE = gql`
  mutation UnmarkAchievementComplete($achievementId: ID!) {
    unmarkAchievementComplete(achievementId: $achievementId) {
      success
      error {
        code
        message
        field
      }
    }
  }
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

// Collection mutations
export const ADD_TO_COLLECTION = gql`
  mutation AddToCollection($input: AddToCollectionInput!) {
    addToCollection(input: $input) {
      success
      collectionItem {
        id
        gameId
        game {
          id
          title
          coverUrl
        }
        platformId
        platform {
          id
          name
          slug
        }
        gameVersionId
        gameVersion {
          id
          name
          isDefault
          digitalOnly
        }
        hasDisc
        hasBox
        hasManual
        hasExtras
        isDigital
        isSealed
        region
        notes
        createdAt
      }
      error {
        code
        message
        field
      }
    }
  }
`;

export const UPDATE_COLLECTION_ITEM = gql`
  mutation UpdateCollectionItem($id: ID!, $input: UpdateCollectionItemInput!) {
    updateCollectionItem(id: $id, input: $input) {
      success
      collectionItem {
        id
        gameId
        game {
          id
          title
          coverUrl
        }
        platformId
        platform {
          id
          name
          slug
        }
        gameVersionId
        gameVersion {
          id
          name
          isDefault
          digitalOnly
        }
        hasDisc
        hasBox
        hasManual
        hasExtras
        isDigital
        isSealed
        region
        notes
        updatedAt
      }
      error {
        code
        message
        field
      }
    }
  }
`;

export const REMOVE_FROM_COLLECTION = gql`
  mutation RemoveFromCollection($id: ID!) {
    removeFromCollection(id: $id) {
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

export const MARK_AS_PURCHASED = gql`
  mutation MarkAsPurchased($id: ID!, $platformId: ID, $purchasePrice: Float, $purchasedAt: DateTime) {
    markAsPurchased(id: $id, platformId: $platformId, purchasePrice: $purchasePrice, purchasedAt: $purchasedAt) {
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
  mutation SetProfileShowcase($list: ShowcaseList!, $gameFamilyIds: [ID!]!) {
    setProfileShowcase(list: $list, gameFamilyIds: $gameFamilyIds) {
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
