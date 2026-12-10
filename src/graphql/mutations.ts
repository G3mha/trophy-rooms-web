import { gql } from "@apollo/client";
import {
  GAME_FRAGMENT,
  ACHIEVEMENT_FRAGMENT,
  ACHIEVEMENT_SET_FRAGMENT,
  PROFILE_FRAGMENT,
} from "./queries";

// Game mutations
export const CREATE_GAME = gql`
  mutation CreateGame($input: CreateGameInput!) {
    createGame(input: $input) {
      success
      game {
        ...GameFields
      }
      error {
        code
        message
        field
      }
    }
  }
  ${GAME_FRAGMENT}
`;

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

export const UPDATE_GAME = gql`
  mutation UpdateGame($id: ID!, $input: UpdateGameInput!) {
    updateGame(id: $id, input: $input) {
      success
      game {
        ...GameFields
      }
      error {
        code
        message
        field
      }
    }
  }
  ${GAME_FRAGMENT}
`;

export const DELETE_GAME = gql`
  mutation DeleteGame($id: ID!) {
    deleteGame(id: $id) {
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

// Achievement mutations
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

// Achievement Set mutations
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
export const SET_GAME_STATUS = gql`
  mutation SetGameStatus($gameId: ID!, $status: GameStatus!, $platformId: ID) {
    setGameStatus(gameId: $gameId, status: $status, platformId: $platformId) {
      success
      userGameId
      status
      platformId
      error {
        code
        message
        field
      }
    }
  }
`;

export const CLEAR_GAME_STATUS = gql`
  mutation ClearGameStatus($gameId: ID!) {
    clearGameStatus(gameId: $gameId) {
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
      buylistItem {
        id
        displayTitle
        displayCoverUrl
        priority
        notes
        estimatedPrice
        itemType
        addedAt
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
