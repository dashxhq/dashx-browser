 
import { TypedDocumentNode as DocumentNode } from '@graphql-typed-document-node/core'
export type Maybe<T> = T | null;
export type InputMaybe<T> = Maybe<T>;
export type Exact<T extends { [key: string]: unknown }> = { [K in keyof T]: T[K] };
export type MakeOptional<T, K extends keyof T> = Omit<T, K> & { [SubKey in K]?: Maybe<T[SubKey]> };
export type MakeMaybe<T, K extends keyof T> = Omit<T, K> & { [SubKey in K]: Maybe<T[SubKey]> };
export type MakeEmpty<T extends { [key: string]: unknown }, K extends keyof T> = { [_ in K]?: never };
export type Incremental<T> = T | { [P in keyof T]?: P extends ' $fragmentName' | '__typename' ? T[P] : never };
/** All built-in and custom scalars, mapped to their actual values */
export type Scalars = {
  ID: { input: string; output: string; }
  String: { input: string; output: string; }
  Boolean: { input: boolean; output: boolean; }
  Int: { input: number; output: number; }
  Float: { input: number; output: number; }
  Decimal: { input: any; output: any; }
  JSON: { input: any; output: any; }
  NaiveDate: { input: any; output: any; }
  Timestamp: { input: any; output: any; }
  UUID: { input: any; output: any; }
  Upload: { input: any; output: any; }
};

export type AddItemToCartInput = {
  accountAnonymousUid?: InputMaybe<Scalars['String']['input']>;
  accountUid?: InputMaybe<Scalars['String']['input']>;
  custom?: InputMaybe<Scalars['JSON']['input']>;
  itemId: Scalars['UUID']['input'];
  pricingId: Scalars['UUID']['input'];
  quantity: Scalars['Decimal']['input'];
  reset: Scalars['Boolean']['input'];
  targetEnvironment?: InputMaybe<Scalars['String']['input']>;
};

export type AiAgentInteractionMode =
  | 'CONVERSATIONAL'
  | 'REALTIME';

export type AiAgentVersionStatus =
  | 'DRAFT'
  | 'PUBLISHED'
  | 'UNPUBLISHED'
  | 'UNPUBLISHING';

export type ApplyCouponToCartInput = {
  accountAnonymousUid?: InputMaybe<Scalars['String']['input']>;
  accountUid?: InputMaybe<Scalars['String']['input']>;
  couponCode: Scalars['String']['input'];
  targetEnvironment?: InputMaybe<Scalars['String']['input']>;
};

export type AssetProcessingStatus =
  | 'COMPLETED'
  | 'FAILED'
  | 'PENDING';

export type AssetUploadStatus =
  | 'CANCELED'
  | 'FAILED'
  | 'PENDING'
  | 'TIMED_OUT'
  | 'UPLOADED';

export type ContactKind =
  | 'ANDROID'
  | 'EMAIL'
  | 'IOS'
  | 'PHONE'
  | 'WEB'
  | 'WHATSAPP';

export type CountPrecision =
  | 'AT_LEAST'
  | 'EXACT';

export type ContactStatus =
  | 'BLACKLISTED'
  | 'NOT_SUBSCRIBED'
  | 'REVOKED'
  | 'SUBSCRIBED'
  | 'UNSUBSCRIBED';

export type ContactStubInput = {
  kind: ContactKind;
  shouldDestroy?: InputMaybe<Scalars['Boolean']['input']>;
  status?: InputMaybe<ContactStatus>;
  tag?: InputMaybe<Scalars['String']['input']>;
  value: Scalars['String']['input'];
};

export type ConversationChannel =
  | 'CALL'
  | 'CHAT'
  | 'EMAIL'
  | 'IN_APP'
  | 'PUSH'
  | 'SMS';

export type ConversationKind =
  | 'ANONYMOUS_GROUP'
  | 'DIRECT'
  | 'NAMED_GROUP';

export type ConversationSubChannel =
  | 'ANDROID'
  | 'DASHX'
  | 'IOS'
  | 'MICROSOFT_TEAMS'
  | 'SIGNAL'
  | 'SLACK'
  | 'TELEGRAM'
  | 'WEB'
  | 'WHATSAPP';

export type CouponDiscountType =
  | 'FIXED'
  | 'PERCENTAGE';

export type FetchCartInput = {
  accountAnonymousUid?: InputMaybe<Scalars['String']['input']>;
  accountUid?: InputMaybe<Scalars['String']['input']>;
  orderId?: InputMaybe<Scalars['UUID']['input']>;
  targetEnvironment?: InputMaybe<Scalars['String']['input']>;
};

export type FetchContactsInput = {
  targetEnvironment?: InputMaybe<Scalars['String']['input']>;
  uid: Scalars['String']['input'];
};

export type FetchInAppMessagesAggregateInput = {
  accountUid: Scalars['String']['input'];
  filter?: InputMaybe<Scalars['JSON']['input']>;
  maxCount?: InputMaybe<Scalars['Int']['input']>;
  targetEnvironment?: InputMaybe<Scalars['String']['input']>;
};

export type FetchInAppMessagesInput = {
  accountUid: Scalars['String']['input'];
  filter?: InputMaybe<Scalars['JSON']['input']>;
  limit?: InputMaybe<Scalars['Int']['input']>;
  page?: InputMaybe<Scalars['Int']['input']>;
  targetEnvironment?: InputMaybe<Scalars['String']['input']>;
};

export type FetchProductVariantReleaseInput = {
  targetEnvironment?: InputMaybe<Scalars['String']['input']>;
  targetVersion: Scalars['String']['input'];
};

export type FetchProductVariantReleaseRuleInput = {
  targetEnvironment?: InputMaybe<Scalars['String']['input']>;
  targetProduct: Scalars['String']['input'];
};

export type FetchRecordInput = {
  exclude?: InputMaybe<Array<Scalars['JSON']['input']>>;
  fields?: InputMaybe<Array<Scalars['JSON']['input']>>;
  include?: InputMaybe<Array<Scalars['JSON']['input']>>;
  language?: InputMaybe<Scalars['String']['input']>;
  preview?: InputMaybe<Scalars['Boolean']['input']>;
  recordId: Scalars['UUID']['input'];
  resource?: InputMaybe<Scalars['String']['input']>;
};

export type FetchStoredPreferencesInput = {
  accountUid: Scalars['String']['input'];
  targetEnvironment?: InputMaybe<Scalars['String']['input']>;
};

export type IdentifyAccountInput = {
  anonymousUid?: InputMaybe<Scalars['String']['input']>;
  email?: InputMaybe<Scalars['String']['input']>;
  firstName?: InputMaybe<Scalars['String']['input']>;
  lastName?: InputMaybe<Scalars['String']['input']>;
  name?: InputMaybe<Scalars['String']['input']>;
  phone?: InputMaybe<Scalars['String']['input']>;
  systemContext?: InputMaybe<SystemContextInput>;
  targetEnvironment?: InputMaybe<Scalars['String']['input']>;
  uid?: InputMaybe<Scalars['String']['input']>;
};

export type InvokeAiAgentInput = {
  conversationId?: InputMaybe<Scalars['UUID']['input']>;
  prompt: Scalars['String']['input'];
  publicEmbedKey: Scalars['String']['input'];
  targetEnvironment?: InputMaybe<Scalars['String']['input']>;
};

export type LoadAiAgentInput = {
  publicEmbedKey: Scalars['String']['input'];
  targetEnvironment?: InputMaybe<Scalars['String']['input']>;
};

export type OrderStatus =
  | 'CANCELED'
  | 'CHECKED_OUT'
  | 'DRAFT'
  | 'INITIAL'
  | 'PAID';

export type PrepareAssetInput = {
  attribute?: InputMaybe<Scalars['String']['input']>;
  externalMetadata?: InputMaybe<Scalars['JSON']['input']>;
  externalUid?: InputMaybe<Scalars['String']['input']>;
  height?: InputMaybe<Scalars['Int']['input']>;
  mimeType: Scalars['String']['input'];
  name: Scalars['String']['input'];
  operation?: InputMaybe<Scalars['String']['input']>;
  parameter?: InputMaybe<Scalars['String']['input']>;
  resource?: InputMaybe<Scalars['String']['input']>;
  size: Scalars['Int']['input'];
  targetEnvironment?: InputMaybe<Scalars['String']['input']>;
  width?: InputMaybe<Scalars['Int']['input']>;
};

export type PricingKind =
  | 'IN_APP'
  | 'REGULAR';

export type PricingRecurringIntervalUnit =
  | 'DAY'
  | 'MONTH'
  | 'WEEK'
  | 'YEAR';

export type RemoveCouponFromCartInput = {
  accountAnonymousUid?: InputMaybe<Scalars['String']['input']>;
  accountUid?: InputMaybe<Scalars['String']['input']>;
  couponCode: Scalars['String']['input'];
  targetEnvironment?: InputMaybe<Scalars['String']['input']>;
};

export type SaveContactsInput = {
  contacts: Array<ContactStubInput>;
  targetEnvironment?: InputMaybe<Scalars['String']['input']>;
  uid: Scalars['String']['input'];
};

export type SaveStoredPreferencesInput = {
  accountUid: Scalars['String']['input'];
  preferenceData: Scalars['JSON']['input'];
  targetEnvironment?: InputMaybe<Scalars['String']['input']>;
};

export type SearchRecordsInput = {
  exclude?: InputMaybe<Array<Scalars['JSON']['input']>>;
  fields?: InputMaybe<Array<Scalars['JSON']['input']>>;
  filter?: InputMaybe<Scalars['JSON']['input']>;
  include?: InputMaybe<Array<Scalars['JSON']['input']>>;
  language?: InputMaybe<Scalars['String']['input']>;
  limit?: InputMaybe<Scalars['Int']['input']>;
  order?: InputMaybe<Array<Scalars['JSON']['input']>>;
  page?: InputMaybe<Scalars['Int']['input']>;
  preview?: InputMaybe<Scalars['Boolean']['input']>;
  project?: InputMaybe<Scalars['String']['input']>;
  resource: Scalars['String']['input'];
};

export type SubscribeContactInput = {
  accountAnonymousUid?: InputMaybe<Scalars['String']['input']>;
  accountUid?: InputMaybe<Scalars['String']['input']>;
  deviceAdvertisingUid?: InputMaybe<Scalars['String']['input']>;
  deviceManufacturer?: InputMaybe<Scalars['String']['input']>;
  deviceModel?: InputMaybe<Scalars['String']['input']>;
  deviceUid?: InputMaybe<Scalars['String']['input']>;
  isDeviceAdTrackingEnabled?: InputMaybe<Scalars['Boolean']['input']>;
  kind: ContactKind;
  metadata?: InputMaybe<Scalars['JSON']['input']>;
  name?: InputMaybe<Scalars['String']['input']>;
  osName?: InputMaybe<Scalars['String']['input']>;
  osVersion?: InputMaybe<Scalars['String']['input']>;
  tag?: InputMaybe<Scalars['String']['input']>;
  targetEnvironment?: InputMaybe<Scalars['String']['input']>;
  userAgent?: InputMaybe<Scalars['String']['input']>;
  value: Scalars['String']['input'];
};

export type SystemContextAppInput = {
  build: Scalars['String']['input'];
  name: Scalars['String']['input'];
  namespace: Scalars['String']['input'];
  version: Scalars['String']['input'];
};

export type SystemContextCampaignInput = {
  content: Scalars['String']['input'];
  medium: Scalars['String']['input'];
  name: Scalars['String']['input'];
  source: Scalars['String']['input'];
  term: Scalars['String']['input'];
};

export type SystemContextDeviceInput = {
  adTrackingEnabled: Scalars['Boolean']['input'];
  advertisingId: Scalars['String']['input'];
  id: Scalars['String']['input'];
  kind: Scalars['String']['input'];
  manufacturer: Scalars['String']['input'];
  model: Scalars['String']['input'];
  name: Scalars['String']['input'];
};

export type SystemContextInput = {
  app?: InputMaybe<SystemContextAppInput>;
  campaign?: InputMaybe<SystemContextCampaignInput>;
  device?: InputMaybe<SystemContextDeviceInput>;
  ipV4: Scalars['String']['input'];
  ipV6?: InputMaybe<Scalars['String']['input']>;
  library?: InputMaybe<SystemContextLibraryInput>;
  locale: Scalars['String']['input'];
  location?: InputMaybe<SystemContextLocationInput>;
  network?: InputMaybe<SystemContextNetworkInput>;
  os?: InputMaybe<SystemContextOsInput>;
  page?: InputMaybe<SystemContextPageInput>;
  screen?: InputMaybe<SystemContextScreenInput>;
  sessionId?: InputMaybe<Scalars['String']['input']>;
  timeZone: Scalars['String']['input'];
  userAgent: Scalars['String']['input'];
};

export type SystemContextLibraryInput = {
  name: Scalars['String']['input'];
  version: Scalars['String']['input'];
};

export type SystemContextLocationInput = {
  city?: InputMaybe<Scalars['String']['input']>;
  country?: InputMaybe<Scalars['String']['input']>;
  latitude?: InputMaybe<Scalars['Decimal']['input']>;
  longitude?: InputMaybe<Scalars['Decimal']['input']>;
  speed?: InputMaybe<Scalars['Decimal']['input']>;
};

export type SystemContextNetworkInput = {
  bluetooth: Scalars['Boolean']['input'];
  carrier: Scalars['String']['input'];
  cellular: Scalars['Boolean']['input'];
  wifi: Scalars['Boolean']['input'];
};

export type SystemContextOsInput = {
  name: Scalars['String']['input'];
  version: Scalars['String']['input'];
};

export type SystemContextPageInput = {
  path: Scalars['String']['input'];
  referrer?: InputMaybe<Scalars['String']['input']>;
  title?: InputMaybe<Scalars['String']['input']>;
  url: Scalars['String']['input'];
};

export type SystemContextScreenInput = {
  density: Scalars['Float']['input'];
  height: Scalars['Int']['input'];
  width: Scalars['Int']['input'];
};

export type TrackEventInput = {
  accountAnonymousUid?: InputMaybe<Scalars['String']['input']>;
  accountUid?: InputMaybe<Scalars['String']['input']>;
  data?: InputMaybe<Scalars['JSON']['input']>;
  event: Scalars['String']['input'];
  systemContext?: InputMaybe<SystemContextInput>;
  timestamp?: InputMaybe<Scalars['Timestamp']['input']>;
};

export type TrackEventsInput = {
  events: Array<TrackedEventInput>;
};

export type TrackMessageInput = {
  id: Scalars['UUID']['input'];
  status: TrackMessageStatus;
  timestamp: Scalars['Timestamp']['input'];
};

export type TrackMessageStatus =
  | 'CLICKED'
  | 'DELIVERED'
  | 'DISMISSED'
  | 'OPENED'
  | 'READ'
  | 'UNREAD';

export type TrackedEventInput = {
  accountAnonymousUid?: InputMaybe<Scalars['String']['input']>;
  accountUid?: InputMaybe<Scalars['String']['input']>;
  data?: InputMaybe<Scalars['JSON']['input']>;
  event: Scalars['String']['input'];
  systemContext?: InputMaybe<SystemContextInput>;
  timestamp?: InputMaybe<Scalars['Timestamp']['input']>;
};

export type TransferCartInput = {
  accountAnonymousUid: Scalars['String']['input'];
  accountUid: Scalars['String']['input'];
  orderId?: InputMaybe<Scalars['UUID']['input']>;
  targetEnvironment?: InputMaybe<Scalars['String']['input']>;
};

export type UnsubscribeContactInput = {
  accountAnonymousUid?: InputMaybe<Scalars['String']['input']>;
  accountUid?: InputMaybe<Scalars['String']['input']>;
  targetEnvironment?: InputMaybe<Scalars['String']['input']>;
  value: Scalars['String']['input'];
};

export type AddItemToCartMutationVariables = Exact<{
  input: AddItemToCartInput;
}>;


export type AddItemToCartMutation = { __typename?: 'Mutation', addItemToCart: { __typename?: 'Order', id: any, status: OrderStatus, subtotal: any, discount: any, tax: any, total: any, gatewayMeta?: any | null, currencyCode: string, orderItems: Array<{ __typename?: 'OrderItem', id: any, quantity: any, unitPrice: any, subtotal: any, discount: any, tax: any, total: any, custom: any, currencyCode: string, item: { __typename?: 'Item', id: any, name: string, identifier: string, description?: string | null, createdAt: any, updatedAt: any, pricings: Array<{ __typename?: 'Pricing', id: any, kind: PricingKind, amount: any, originalAmount?: any | null, isRecurring: boolean, recurringInterval: number, recurringIntervalUnit: PricingRecurringIntervalUnit, appleProductIdentifier?: string | null, googleProductIdentifier?: string | null, currencyCode: string, createdAt: any, updatedAt: any }> } }>, couponRedemptions: Array<{ __typename?: 'CouponRedemption', coupon: { __typename?: 'Coupon', name: string, identifier: string, discountType: CouponDiscountType, discountAmount: any, currencyCode?: string | null, expiresAt?: any | null } }> } };

export type ApplyCouponToCartMutationVariables = Exact<{
  input: ApplyCouponToCartInput;
}>;


export type ApplyCouponToCartMutation = { __typename?: 'Mutation', applyCouponToCart: { __typename?: 'Order', id: any, status: OrderStatus, subtotal: any, discount: any, tax: any, total: any, gatewayMeta?: any | null, currencyCode: string, orderItems: Array<{ __typename?: 'OrderItem', id: any, quantity: any, unitPrice: any, subtotal: any, discount: any, tax: any, total: any, custom: any, currencyCode: string, item: { __typename?: 'Item', id: any, name: string, identifier: string, description?: string | null, createdAt: any, updatedAt: any, pricings: Array<{ __typename?: 'Pricing', id: any, kind: PricingKind, amount: any, originalAmount?: any | null, isRecurring: boolean, recurringInterval: number, recurringIntervalUnit: PricingRecurringIntervalUnit, appleProductIdentifier?: string | null, googleProductIdentifier?: string | null, currencyCode: string, createdAt: any, updatedAt: any }> } }>, couponRedemptions: Array<{ __typename?: 'CouponRedemption', coupon: { __typename?: 'Coupon', name: string, identifier: string, discountType: CouponDiscountType, discountAmount: any, currencyCode?: string | null, expiresAt?: any | null } }> } };

export type AssetQueryVariables = Exact<{
  id: Scalars['UUID']['input'];
}>;


export type AssetQuery = { __typename?: 'Query', asset: { __typename?: 'Asset', attributeId?: any | null, createdAt: any, data: any, id: any, mimeType?: string | null, name?: string | null, processingStatus: AssetProcessingStatus, resourceId?: any | null, size?: number | null, storageProviderId?: any | null, updatedAt: any, uploadStatus: AssetUploadStatus, uploaderId?: any | null, url?: string | null, workspaceId: any } };

export type AssetFragmentFragment = { __typename?: 'Asset', attributeId?: any | null, createdAt: any, data: any, id: any, mimeType?: string | null, name?: string | null, processingStatus: AssetProcessingStatus, resourceId?: any | null, size?: number | null, storageProviderId?: any | null, updatedAt: any, uploadStatus: AssetUploadStatus, uploaderId?: any | null, url?: string | null, workspaceId: any };

export type CartFragmentFragment = { __typename?: 'Order', id: any, status: OrderStatus, subtotal: any, discount: any, tax: any, total: any, gatewayMeta?: any | null, currencyCode: string, orderItems: Array<{ __typename?: 'OrderItem', id: any, quantity: any, unitPrice: any, subtotal: any, discount: any, tax: any, total: any, custom: any, currencyCode: string, item: { __typename?: 'Item', id: any, name: string, identifier: string, description?: string | null, createdAt: any, updatedAt: any, pricings: Array<{ __typename?: 'Pricing', id: any, kind: PricingKind, amount: any, originalAmount?: any | null, isRecurring: boolean, recurringInterval: number, recurringIntervalUnit: PricingRecurringIntervalUnit, appleProductIdentifier?: string | null, googleProductIdentifier?: string | null, currencyCode: string, createdAt: any, updatedAt: any }> } }>, couponRedemptions: Array<{ __typename?: 'CouponRedemption', coupon: { __typename?: 'Coupon', name: string, identifier: string, discountType: CouponDiscountType, discountAmount: any, currencyCode?: string | null, expiresAt?: any | null } }> };

export type ChatConversationSummaryFragmentFragment = { __typename?: 'ChatConversationSummary', conversationId: any, category: string, status: string, title: string, lastMessagePreview?: string | null, lastMessageAt?: string | null, lastSenderKind?: string | null, activityAt: string, unreadCount: number, context?: { __typename?: 'ChatConversationContext', kind: string, subtype?: string | null, id: string, reference?: string | null, name?: string | null } | null, topic?: { __typename?: 'ChatConversationTopic', id: string, label: string } | null, assignedGroups: Array<{ __typename?: 'AssignedGroupSummary', id: string, name: string }> };

export type ContactFragmentFragment = { __typename?: 'Contact', id: any, accountId: any, name?: string | null, kind: ContactKind, value: string, unverifiedValue?: string | null, verifiedAt?: any | null, status: ContactStatus, tag?: string | null, createdAt: any, updatedAt: any };

export type ConversationFragmentFragment = { __typename?: 'Conversation', id: any, workspaceId: any, kind: ConversationKind, name?: string | null, channel: ConversationChannel, subChannel?: ConversationSubChannel | null, environmentId: any, idempotencyKey?: string | null, createdAt: any, updatedAt: any, messages: Array<{ __typename?: 'Message', id: any, attachments?: Array<any> | null, broadcastId?: any | null, conversationId?: any | null, integrationId?: any | null, data?: any | null, renderedContent: any, report?: any | null, failedSendAttempts: number, failedDeliveryAttempts?: number | null, lastDeliveryFailureAt?: any | null, lastSendFailureAt?: any | null, failureReason?: string | null, unsubscribedAt?: any | null, firstClickedAt?: any | null, complainedAt?: any | null, failedAt?: any | null, sentAt?: any | null, deliveredAt?: any | null, firstOpenedAt?: any | null, externalUid?: string | null, queuedAt?: any | null, createdAt: any, updatedAt: any }> };

export type ConversationsListQueryVariables = Exact<{
  filter?: InputMaybe<Scalars['JSON']['input']>;
  limit?: InputMaybe<Scalars['Int']['input']>;
  order?: InputMaybe<Array<Scalars['JSON']['input']> | Scalars['JSON']['input']>;
  page?: InputMaybe<Scalars['Int']['input']>;
}>;


export type ConversationsListQuery = { __typename?: 'Query', conversationsList: Array<{ __typename?: 'Conversation', id: any, workspaceId: any, kind: ConversationKind, name?: string | null, channel: ConversationChannel, subChannel?: ConversationSubChannel | null, environmentId: any, idempotencyKey?: string | null, createdAt: any, updatedAt: any, messages: Array<{ __typename?: 'Message', id: any, attachments?: Array<any> | null, broadcastId?: any | null, conversationId?: any | null, integrationId?: any | null, data?: any | null, renderedContent: any, report?: any | null, failedSendAttempts: number, failedDeliveryAttempts?: number | null, lastDeliveryFailureAt?: any | null, lastSendFailureAt?: any | null, failureReason?: string | null, unsubscribedAt?: any | null, firstClickedAt?: any | null, complainedAt?: any | null, failedAt?: any | null, sentAt?: any | null, deliveredAt?: any | null, firstOpenedAt?: any | null, externalUid?: string | null, queuedAt?: any | null, createdAt: any, updatedAt: any }> }> };

export type FetchCartQueryVariables = Exact<{
  input: FetchCartInput;
}>;


export type FetchCartQuery = { __typename?: 'Query', fetchCart: { __typename?: 'Order', id: any, status: OrderStatus, subtotal: any, discount: any, tax: any, total: any, gatewayMeta?: any | null, currencyCode: string, orderItems: Array<{ __typename?: 'OrderItem', id: any, quantity: any, unitPrice: any, subtotal: any, discount: any, tax: any, total: any, custom: any, currencyCode: string, item: { __typename?: 'Item', id: any, name: string, identifier: string, description?: string | null, createdAt: any, updatedAt: any, pricings: Array<{ __typename?: 'Pricing', id: any, kind: PricingKind, amount: any, originalAmount?: any | null, isRecurring: boolean, recurringInterval: number, recurringIntervalUnit: PricingRecurringIntervalUnit, appleProductIdentifier?: string | null, googleProductIdentifier?: string | null, currencyCode: string, createdAt: any, updatedAt: any }> } }>, couponRedemptions: Array<{ __typename?: 'CouponRedemption', coupon: { __typename?: 'Coupon', name: string, identifier: string, discountType: CouponDiscountType, discountAmount: any, currencyCode?: string | null, expiresAt?: any | null } }> } };

export type FetchContactsQueryVariables = Exact<{
  input: FetchContactsInput;
}>;


export type FetchContactsQuery = { __typename?: 'Query', fetchContacts: { __typename?: 'FetchContactsResponse', contacts: Array<{ __typename?: 'Contact', id: any, accountId: any, name?: string | null, kind: ContactKind, value: string, unverifiedValue?: string | null, verifiedAt?: any | null, status: ContactStatus, tag?: string | null, createdAt: any, updatedAt: any }> } };

export type FetchInAppChatConversationQueryVariables = Exact<{
  identityId: Scalars['UUID']['input'];
  conversationId: Scalars['UUID']['input'];
}>;


export type FetchInAppChatConversationQuery = { __typename?: 'Query', fetchInAppChatConversation: { __typename?: 'ChatConversationSummary', conversationId: any, category: string, status: string, title: string, lastMessagePreview?: string | null, lastMessageAt?: string | null, lastSenderKind?: string | null, activityAt: string, unreadCount: number, context?: { __typename?: 'ChatConversationContext', kind: string, subtype?: string | null, id: string, reference?: string | null, name?: string | null } | null, topic?: { __typename?: 'ChatConversationTopic', id: string, label: string } | null, assignedGroups: Array<{ __typename?: 'AssignedGroupSummary', id: string, name: string }> } };

export type FetchInAppChatConversationsQueryVariables = Exact<{
  identityId: Scalars['UUID']['input'];
  limit?: InputMaybe<Scalars['Int']['input']>;
  page?: InputMaybe<Scalars['Int']['input']>;
  statuses?: InputMaybe<Array<Scalars['String']['input']> | Scalars['String']['input']>;
  properties?: InputMaybe<Scalars['JSON']['input']>;
}>;


export type FetchInAppChatConversationsQuery = { __typename?: 'Query', fetchInAppChatConversations: Array<{ __typename?: 'ChatConversationSummary', conversationId: any, category: string, status: string, title: string, lastMessagePreview?: string | null, lastMessageAt?: string | null, lastSenderKind?: string | null, activityAt: string, unreadCount: number, context?: { __typename?: 'ChatConversationContext', kind: string, subtype?: string | null, id: string, reference?: string | null, name?: string | null } | null, topic?: { __typename?: 'ChatConversationTopic', id: string, label: string } | null, assignedGroups: Array<{ __typename?: 'AssignedGroupSummary', id: string, name: string }> }> };

export type FetchInAppChatMessagesQueryVariables = Exact<{
  conversationId: Scalars['UUID']['input'];
  limit?: InputMaybe<Scalars['Int']['input']>;
  page?: InputMaybe<Scalars['Int']['input']>;
}>;


export type FetchInAppChatMessagesQuery = { __typename?: 'Query', fetchInAppChatMessages: Array<{ __typename?: 'Message', id: any, conversationId?: any | null, renderedContent: any, externalUid?: string | null, senderId?: any | null, aiRole?: string | null, sentAt?: any | null, createdAt: any }> };

export type FetchInAppMessagesQueryVariables = Exact<{
  input: FetchInAppMessagesInput;
}>;


export type FetchInAppMessagesQuery = { __typename?: 'Query', messages: Array<{ __typename?: 'Message', id: any, sentAt?: any | null, readAt?: any | null, renderedContent: any }> };

export type FetchInAppMessagesAggregateQueryVariables = Exact<{
  input: FetchInAppMessagesAggregateInput;
}>;


export type FetchInAppMessagesAggregateQuery = { __typename?: 'Query', messagesAggregate: { __typename?: 'FetchInAppMessagesAggregateResponse', count?: number | null, precision: CountPrecision } };

export type FetchProductVariantReleaseQueryVariables = Exact<{
  input: FetchProductVariantReleaseInput;
}>;


export type FetchProductVariantReleaseQuery = { __typename?: 'Query', productVariantRelease: { __typename?: 'ProductVariantRelease', id: any, productVariantId: any, versionName: string, versionNumber: number, releaseNotes?: string | null, createdAt: any, updatedAt: any } };

export type FetchProductVariantReleaseRuleQueryVariables = Exact<{
  input: FetchProductVariantReleaseRuleInput;
}>;


export type FetchProductVariantReleaseRuleQuery = { __typename?: 'Query', productVariantReleaseRule: { __typename?: 'ProductVariantReleaseRule', id: any, productVariantId: any, minimumReleaseId: any, recommendedReleaseId: any, latestReleaseId: any, autoRecommendNewReleases: boolean, createdAt: any, updatedAt: any, minimumRelease: { __typename?: 'ProductVariantRelease', id: any, productVariantId: any, versionName: string, versionNumber: number, releaseNotes?: string | null, createdAt: any, updatedAt: any }, recommendedRelease: { __typename?: 'ProductVariantRelease', id: any, productVariantId: any, versionName: string, versionNumber: number, releaseNotes?: string | null, createdAt: any, updatedAt: any }, latestRelease: { __typename?: 'ProductVariantRelease', id: any, productVariantId: any, versionName: string, versionNumber: number, releaseNotes?: string | null, createdAt: any, updatedAt: any } } };

export type FetchRecordQueryVariables = Exact<{
  input: FetchRecordInput;
}>;


export type FetchRecordQuery = { __typename?: 'Query', fetchRecord: any };

export type FetchStoredPreferencesQueryVariables = Exact<{
  input: FetchStoredPreferencesInput;
}>;


export type FetchStoredPreferencesQuery = { __typename?: 'Query', fetchStoredPreferences: { __typename?: 'FetchStoredPreferencesResponse', preferenceData: any } };

export type IdentifyAccountMutationVariables = Exact<{
  input: IdentifyAccountInput;
}>;


export type IdentifyAccountMutation = { __typename?: 'Mutation', identifyAccount: { __typename?: 'Account', id: any } };

export type InvokeAiAgentQueryVariables = Exact<{
  input: InvokeAiAgentInput;
}>;


export type InvokeAiAgentQuery = { __typename?: 'Query', invokeAiAgent: { __typename?: 'InvokeAiAgentResponse', conversationId: any, messages: Array<{ __typename?: 'Message', id: any, attachments?: Array<any> | null, broadcastId?: any | null, conversationId?: any | null, integrationId?: any | null, data?: any | null, renderedContent: any, report?: any | null, failedSendAttempts: number, failedDeliveryAttempts?: number | null, lastDeliveryFailureAt?: any | null, lastSendFailureAt?: any | null, failureReason?: string | null, unsubscribedAt?: any | null, firstClickedAt?: any | null, complainedAt?: any | null, failedAt?: any | null, sentAt?: any | null, deliveredAt?: any | null, firstOpenedAt?: any | null, externalUid?: string | null, queuedAt?: any | null, createdAt: any, updatedAt: any }> } };

export type ItemFragmentFragment = { __typename?: 'Item', id: any, name: string, identifier: string, description?: string | null, createdAt: any, updatedAt: any, pricings: Array<{ __typename?: 'Pricing', id: any, kind: PricingKind, amount: any, originalAmount?: any | null, isRecurring: boolean, recurringInterval: number, recurringIntervalUnit: PricingRecurringIntervalUnit, appleProductIdentifier?: string | null, googleProductIdentifier?: string | null, currencyCode: string, createdAt: any, updatedAt: any }> };

export type LoadAiAgentQueryVariables = Exact<{
  input: LoadAiAgentInput;
}>;


export type LoadAiAgentQuery = { __typename?: 'Query', loadAiAgent: { __typename?: 'LoadAiAgentResponse', id: any, name: string, identifier: string, avatar?: string | null, versionId: any, starterMessages?: Array<any> | null, starterSuggestions?: Array<any> | null, status: AiAgentVersionStatus, interactionMode: AiAgentInteractionMode } };

export type LoadInAppChatAgentQueryVariables = Exact<{
  identityId: Scalars['UUID']['input'];
}>;


export type LoadInAppChatAgentQuery = { __typename?: 'Query', loadInAppChatAgent: { __typename?: 'InAppChatAgent', id: any, name: string, avatar?: string | null, starterMessages?: Array<any> | null, starterSuggestions?: Array<any> | null, showStarterSuggestionLabel: boolean } };

export type MarkInAppChatConversationReadMutationVariables = Exact<{
  identityId: Scalars['UUID']['input'];
  conversationId: Scalars['UUID']['input'];
  lastMessageId: Scalars['UUID']['input'];
}>;


export type MarkInAppChatConversationReadMutation = { __typename?: 'Mutation', markInAppChatConversationRead: { __typename?: 'MarkInAppChatConversationReadResponse', success: boolean } };

export type MessageFragmentFragment = { __typename?: 'Message', id: any, attachments?: Array<any> | null, broadcastId?: any | null, conversationId?: any | null, integrationId?: any | null, data?: any | null, renderedContent: any, report?: any | null, failedSendAttempts: number, failedDeliveryAttempts?: number | null, lastDeliveryFailureAt?: any | null, lastSendFailureAt?: any | null, failureReason?: string | null, unsubscribedAt?: any | null, firstClickedAt?: any | null, complainedAt?: any | null, failedAt?: any | null, sentAt?: any | null, deliveredAt?: any | null, firstOpenedAt?: any | null, externalUid?: string | null, queuedAt?: any | null, createdAt: any, updatedAt: any };

export type PrepareAssetMutationVariables = Exact<{
  input: PrepareAssetInput;
}>;


export type PrepareAssetMutation = { __typename?: 'Mutation', prepareAsset: { __typename?: 'Asset', attributeId?: any | null, createdAt: any, data: any, id: any, mimeType?: string | null, name?: string | null, processingStatus: AssetProcessingStatus, resourceId?: any | null, size?: number | null, storageProviderId?: any | null, updatedAt: any, uploadStatus: AssetUploadStatus, uploaderId?: any | null, url?: string | null, workspaceId: any } };

export type ProductVariantReleaseFragmentFragment = { __typename?: 'ProductVariantRelease', id: any, productVariantId: any, versionName: string, versionNumber: number, releaseNotes?: string | null, createdAt: any, updatedAt: any };

export type RemoveCouponFromCartMutationVariables = Exact<{
  input: RemoveCouponFromCartInput;
}>;


export type RemoveCouponFromCartMutation = { __typename?: 'Mutation', removeCouponFromCart: { __typename?: 'Order', id: any, status: OrderStatus, subtotal: any, discount: any, tax: any, total: any, gatewayMeta?: any | null, currencyCode: string, orderItems: Array<{ __typename?: 'OrderItem', id: any, quantity: any, unitPrice: any, subtotal: any, discount: any, tax: any, total: any, custom: any, currencyCode: string, item: { __typename?: 'Item', id: any, name: string, identifier: string, description?: string | null, createdAt: any, updatedAt: any, pricings: Array<{ __typename?: 'Pricing', id: any, kind: PricingKind, amount: any, originalAmount?: any | null, isRecurring: boolean, recurringInterval: number, recurringIntervalUnit: PricingRecurringIntervalUnit, appleProductIdentifier?: string | null, googleProductIdentifier?: string | null, currencyCode: string, createdAt: any, updatedAt: any }> } }>, couponRedemptions: Array<{ __typename?: 'CouponRedemption', coupon: { __typename?: 'Coupon', name: string, identifier: string, discountType: CouponDiscountType, discountAmount: any, currencyCode?: string | null, expiresAt?: any | null } }> } };

export type ResolveInAppChatConversationMutationVariables = Exact<{
  identityId: Scalars['UUID']['input'];
  conversationId: Scalars['UUID']['input'];
}>;


export type ResolveInAppChatConversationMutation = { __typename?: 'Mutation', resolveInAppChatConversation: { __typename?: 'ChatConversationSummary', conversationId: any, category: string, status: string, title: string, lastMessagePreview?: string | null, lastMessageAt?: string | null, lastSenderKind?: string | null, activityAt: string, unreadCount: number, context?: { __typename?: 'ChatConversationContext', kind: string, subtype?: string | null, id: string, reference?: string | null, name?: string | null } | null, topic?: { __typename?: 'ChatConversationTopic', id: string, label: string } | null, assignedGroups: Array<{ __typename?: 'AssignedGroupSummary', id: string, name: string }> } };

export type SaveContactsMutationVariables = Exact<{
  input: SaveContactsInput;
}>;


export type SaveContactsMutation = { __typename?: 'Mutation', saveContacts: { __typename?: 'SaveContactsResponse', contacts: Array<{ __typename?: 'Contact', id: any, accountId: any, name?: string | null, kind: ContactKind, value: string, unverifiedValue?: string | null, verifiedAt?: any | null, status: ContactStatus, tag?: string | null, createdAt: any, updatedAt: any }> } };

export type SaveStoredPreferencesMutationVariables = Exact<{
  input: SaveStoredPreferencesInput;
}>;


export type SaveStoredPreferencesMutation = { __typename?: 'Mutation', saveStoredPreferences: { __typename?: 'SaveStoredPreferencesResponse', success: boolean } };

export type SearchRecordsQueryVariables = Exact<{
  input: SearchRecordsInput;
}>;


export type SearchRecordsQuery = { __typename?: 'Query', searchRecords: Array<any> };

export type SendInAppChatMessageMutationVariables = Exact<{
  conversationId: Scalars['UUID']['input'];
  identityId: Scalars['UUID']['input'];
  content: Scalars['JSON']['input'];
  clientMessageId: Scalars['String']['input'];
}>;


export type SendInAppChatMessageMutation = { __typename?: 'Mutation', sendInAppChatMessage: { __typename?: 'Message', id: any, conversationId?: any | null, renderedContent: any, externalUid?: string | null, senderId?: any | null, aiRole?: string | null, sentAt?: any | null, createdAt: any } };

export type SubscribeContactMutationVariables = Exact<{
  input: SubscribeContactInput;
}>;


export type SubscribeContactMutation = { __typename?: 'Mutation', subscribeContact: { __typename?: 'Contact', id: any, value: string } };

export type SummarizeInAppChatConversationsQueryVariables = Exact<{
  identityId: Scalars['UUID']['input'];
  statuses?: InputMaybe<Array<Scalars['String']['input']> | Scalars['String']['input']>;
  properties?: InputMaybe<Scalars['JSON']['input']>;
}>;


export type SummarizeInAppChatConversationsQuery = { __typename?: 'Query', summarizeInAppChatConversations: { __typename?: 'SummarizeInAppChatConversationsResponse', count: number } };

export type SummarizeInAppChatMessagesQueryVariables = Exact<{
  conversationId: Scalars['UUID']['input'];
}>;


export type SummarizeInAppChatMessagesQuery = { __typename?: 'Query', summarizeInAppChatMessages: { __typename?: 'SummarizeInAppChatMessagesResponse', count: number } };

export type SummarizeInAppChatUnreadQueryVariables = Exact<{
  identityId: Scalars['UUID']['input'];
}>;


export type SummarizeInAppChatUnreadQuery = { __typename?: 'Query', summarizeInAppChatUnread: { __typename?: 'SummarizeInAppChatUnreadResponse', count: number } };

export type TrackEventMutationVariables = Exact<{
  input: TrackEventInput;
}>;


export type TrackEventMutation = { __typename?: 'Mutation', trackEvent: { __typename?: 'TrackEventResponse', success: boolean } };

export type TrackEventsMutationVariables = Exact<{
  input: TrackEventsInput;
}>;


export type TrackEventsMutation = { __typename?: 'Mutation', trackEvents: { __typename?: 'TrackEventsResponse', success: boolean } };

export type TrackMessageMutationVariables = Exact<{
  input: TrackMessageInput;
}>;


export type TrackMessageMutation = { __typename?: 'Mutation', trackMessage: { __typename?: 'TrackMessageResponse', success: boolean } };

export type TransferCartMutationVariables = Exact<{
  input: TransferCartInput;
}>;


export type TransferCartMutation = { __typename?: 'Mutation', transferCart: { __typename?: 'Order', id: any, status: OrderStatus, subtotal: any, discount: any, tax: any, total: any, gatewayMeta?: any | null, currencyCode: string, orderItems: Array<{ __typename?: 'OrderItem', id: any, quantity: any, unitPrice: any, subtotal: any, discount: any, tax: any, total: any, custom: any, currencyCode: string, item: { __typename?: 'Item', id: any, name: string, identifier: string, description?: string | null, createdAt: any, updatedAt: any, pricings: Array<{ __typename?: 'Pricing', id: any, kind: PricingKind, amount: any, originalAmount?: any | null, isRecurring: boolean, recurringInterval: number, recurringIntervalUnit: PricingRecurringIntervalUnit, appleProductIdentifier?: string | null, googleProductIdentifier?: string | null, currencyCode: string, createdAt: any, updatedAt: any }> } }>, couponRedemptions: Array<{ __typename?: 'CouponRedemption', coupon: { __typename?: 'Coupon', name: string, identifier: string, discountType: CouponDiscountType, discountAmount: any, currencyCode?: string | null, expiresAt?: any | null } }> } };

export type UnsubscribeContactMutationVariables = Exact<{
  input: UnsubscribeContactInput;
}>;


export type UnsubscribeContactMutation = { __typename?: 'Mutation', unsubscribeContact: { __typename?: 'UnsubscribeContactResponse', success: boolean } };

export const AssetFragmentFragmentDoc = {'kind':'Document','definitions':[ {'kind':'FragmentDefinition','name':{'kind':'Name','value':'AssetFragment'},'typeCondition':{'kind':'NamedType','name':{'kind':'Name','value':'Asset'}},'selectionSet':{'kind':'SelectionSet','selections':[ {'kind':'Field','name':{'kind':'Name','value':'attributeId'}},{'kind':'Field','name':{'kind':'Name','value':'createdAt'}},{'kind':'Field','name':{'kind':'Name','value':'data'}},{'kind':'Field','name':{'kind':'Name','value':'id'}},{'kind':'Field','name':{'kind':'Name','value':'mimeType'}},{'kind':'Field','name':{'kind':'Name','value':'name'}},{'kind':'Field','name':{'kind':'Name','value':'processingStatus'}},{'kind':'Field','name':{'kind':'Name','value':'resourceId'}},{'kind':'Field','name':{'kind':'Name','value':'size'}},{'kind':'Field','name':{'kind':'Name','value':'storageProviderId'}},{'kind':'Field','name':{'kind':'Name','value':'updatedAt'}},{'kind':'Field','name':{'kind':'Name','value':'uploadStatus'}},{'kind':'Field','name':{'kind':'Name','value':'uploaderId'}},{'kind':'Field','name':{'kind':'Name','value':'url'}},{'kind':'Field','name':{'kind':'Name','value':'workspaceId'}} ]}} ]} as unknown as DocumentNode<AssetFragmentFragment, unknown>
export const ItemFragmentFragmentDoc = {'kind':'Document','definitions':[ {'kind':'FragmentDefinition','name':{'kind':'Name','value':'ItemFragment'},'typeCondition':{'kind':'NamedType','name':{'kind':'Name','value':'Item'}},'selectionSet':{'kind':'SelectionSet','selections':[ {'kind':'Field','name':{'kind':'Name','value':'id'}},{'kind':'Field','name':{'kind':'Name','value':'name'}},{'kind':'Field','name':{'kind':'Name','value':'identifier'}},{'kind':'Field','name':{'kind':'Name','value':'description'}},{'kind':'Field','name':{'kind':'Name','value':'createdAt'}},{'kind':'Field','name':{'kind':'Name','value':'updatedAt'}},{'kind':'Field','name':{'kind':'Name','value':'pricings'},'selectionSet':{'kind':'SelectionSet','selections':[ {'kind':'Field','name':{'kind':'Name','value':'id'}},{'kind':'Field','name':{'kind':'Name','value':'kind'}},{'kind':'Field','name':{'kind':'Name','value':'amount'}},{'kind':'Field','name':{'kind':'Name','value':'originalAmount'}},{'kind':'Field','name':{'kind':'Name','value':'isRecurring'}},{'kind':'Field','name':{'kind':'Name','value':'recurringInterval'}},{'kind':'Field','name':{'kind':'Name','value':'recurringIntervalUnit'}},{'kind':'Field','name':{'kind':'Name','value':'appleProductIdentifier'}},{'kind':'Field','name':{'kind':'Name','value':'googleProductIdentifier'}},{'kind':'Field','name':{'kind':'Name','value':'currencyCode'}},{'kind':'Field','name':{'kind':'Name','value':'createdAt'}},{'kind':'Field','name':{'kind':'Name','value':'updatedAt'}} ]}} ]}} ]} as unknown as DocumentNode<ItemFragmentFragment, unknown>
export const CartFragmentFragmentDoc = {'kind':'Document','definitions':[ {'kind':'FragmentDefinition','name':{'kind':'Name','value':'CartFragment'},'typeCondition':{'kind':'NamedType','name':{'kind':'Name','value':'Order'}},'selectionSet':{'kind':'SelectionSet','selections':[ {'kind':'Field','name':{'kind':'Name','value':'id'}},{'kind':'Field','name':{'kind':'Name','value':'status'}},{'kind':'Field','name':{'kind':'Name','value':'subtotal'}},{'kind':'Field','name':{'kind':'Name','value':'discount'}},{'kind':'Field','name':{'kind':'Name','value':'tax'}},{'kind':'Field','name':{'kind':'Name','value':'total'}},{'kind':'Field','name':{'kind':'Name','value':'gatewayMeta'}},{'kind':'Field','name':{'kind':'Name','value':'currencyCode'}},{'kind':'Field','name':{'kind':'Name','value':'orderItems'},'selectionSet':{'kind':'SelectionSet','selections':[ {'kind':'Field','name':{'kind':'Name','value':'id'}},{'kind':'Field','name':{'kind':'Name','value':'quantity'}},{'kind':'Field','name':{'kind':'Name','value':'unitPrice'}},{'kind':'Field','name':{'kind':'Name','value':'subtotal'}},{'kind':'Field','name':{'kind':'Name','value':'discount'}},{'kind':'Field','name':{'kind':'Name','value':'tax'}},{'kind':'Field','name':{'kind':'Name','value':'total'}},{'kind':'Field','name':{'kind':'Name','value':'custom'}},{'kind':'Field','name':{'kind':'Name','value':'currencyCode'}},{'kind':'Field','name':{'kind':'Name','value':'item'},'selectionSet':{'kind':'SelectionSet','selections':[ {'kind':'FragmentSpread','name':{'kind':'Name','value':'ItemFragment'}} ]}} ]}},{'kind':'Field','name':{'kind':'Name','value':'couponRedemptions'},'selectionSet':{'kind':'SelectionSet','selections':[ {'kind':'Field','name':{'kind':'Name','value':'coupon'},'selectionSet':{'kind':'SelectionSet','selections':[ {'kind':'Field','name':{'kind':'Name','value':'name'}},{'kind':'Field','name':{'kind':'Name','value':'identifier'}},{'kind':'Field','name':{'kind':'Name','value':'discountType'}},{'kind':'Field','name':{'kind':'Name','value':'discountAmount'}},{'kind':'Field','name':{'kind':'Name','value':'currencyCode'}},{'kind':'Field','name':{'kind':'Name','value':'expiresAt'}} ]}} ]}} ]}},{'kind':'FragmentDefinition','name':{'kind':'Name','value':'ItemFragment'},'typeCondition':{'kind':'NamedType','name':{'kind':'Name','value':'Item'}},'selectionSet':{'kind':'SelectionSet','selections':[ {'kind':'Field','name':{'kind':'Name','value':'id'}},{'kind':'Field','name':{'kind':'Name','value':'name'}},{'kind':'Field','name':{'kind':'Name','value':'identifier'}},{'kind':'Field','name':{'kind':'Name','value':'description'}},{'kind':'Field','name':{'kind':'Name','value':'createdAt'}},{'kind':'Field','name':{'kind':'Name','value':'updatedAt'}},{'kind':'Field','name':{'kind':'Name','value':'pricings'},'selectionSet':{'kind':'SelectionSet','selections':[ {'kind':'Field','name':{'kind':'Name','value':'id'}},{'kind':'Field','name':{'kind':'Name','value':'kind'}},{'kind':'Field','name':{'kind':'Name','value':'amount'}},{'kind':'Field','name':{'kind':'Name','value':'originalAmount'}},{'kind':'Field','name':{'kind':'Name','value':'isRecurring'}},{'kind':'Field','name':{'kind':'Name','value':'recurringInterval'}},{'kind':'Field','name':{'kind':'Name','value':'recurringIntervalUnit'}},{'kind':'Field','name':{'kind':'Name','value':'appleProductIdentifier'}},{'kind':'Field','name':{'kind':'Name','value':'googleProductIdentifier'}},{'kind':'Field','name':{'kind':'Name','value':'currencyCode'}},{'kind':'Field','name':{'kind':'Name','value':'createdAt'}},{'kind':'Field','name':{'kind':'Name','value':'updatedAt'}} ]}} ]}} ]} as unknown as DocumentNode<CartFragmentFragment, unknown>
export const ChatConversationSummaryFragmentFragmentDoc = {'kind':'Document','definitions':[ {'kind':'FragmentDefinition','name':{'kind':'Name','value':'ChatConversationSummaryFragment'},'typeCondition':{'kind':'NamedType','name':{'kind':'Name','value':'ChatConversationSummary'}},'selectionSet':{'kind':'SelectionSet','selections':[ {'kind':'Field','name':{'kind':'Name','value':'conversationId'}},{'kind':'Field','name':{'kind':'Name','value':'category'}},{'kind':'Field','name':{'kind':'Name','value':'context'},'selectionSet':{'kind':'SelectionSet','selections':[ {'kind':'Field','name':{'kind':'Name','value':'kind'}},{'kind':'Field','name':{'kind':'Name','value':'subtype'}},{'kind':'Field','name':{'kind':'Name','value':'id'}},{'kind':'Field','name':{'kind':'Name','value':'reference'}},{'kind':'Field','name':{'kind':'Name','value':'name'}} ]}},{'kind':'Field','name':{'kind':'Name','value':'topic'},'selectionSet':{'kind':'SelectionSet','selections':[ {'kind':'Field','name':{'kind':'Name','value':'id'}},{'kind':'Field','name':{'kind':'Name','value':'label'}} ]}},{'kind':'Field','name':{'kind':'Name','value':'status'}},{'kind':'Field','name':{'kind':'Name','value':'title'}},{'kind':'Field','name':{'kind':'Name','value':'lastMessagePreview'}},{'kind':'Field','name':{'kind':'Name','value':'lastMessageAt'}},{'kind':'Field','name':{'kind':'Name','value':'lastSenderKind'}},{'kind':'Field','name':{'kind':'Name','value':'activityAt'}},{'kind':'Field','name':{'kind':'Name','value':'assignedGroups'},'selectionSet':{'kind':'SelectionSet','selections':[ {'kind':'Field','name':{'kind':'Name','value':'id'}},{'kind':'Field','name':{'kind':'Name','value':'name'}} ]}},{'kind':'Field','name':{'kind':'Name','value':'unreadCount'}} ]}} ]} as unknown as DocumentNode<ChatConversationSummaryFragmentFragment, unknown>
export const ContactFragmentFragmentDoc = {'kind':'Document','definitions':[ {'kind':'FragmentDefinition','name':{'kind':'Name','value':'ContactFragment'},'typeCondition':{'kind':'NamedType','name':{'kind':'Name','value':'Contact'}},'selectionSet':{'kind':'SelectionSet','selections':[ {'kind':'Field','name':{'kind':'Name','value':'id'}},{'kind':'Field','name':{'kind':'Name','value':'accountId'}},{'kind':'Field','name':{'kind':'Name','value':'name'}},{'kind':'Field','name':{'kind':'Name','value':'kind'}},{'kind':'Field','name':{'kind':'Name','value':'value'}},{'kind':'Field','name':{'kind':'Name','value':'unverifiedValue'}},{'kind':'Field','name':{'kind':'Name','value':'verifiedAt'}},{'kind':'Field','name':{'kind':'Name','value':'status'}},{'kind':'Field','name':{'kind':'Name','value':'tag'}},{'kind':'Field','name':{'kind':'Name','value':'createdAt'}},{'kind':'Field','name':{'kind':'Name','value':'updatedAt'}} ]}} ]} as unknown as DocumentNode<ContactFragmentFragment, unknown>
export const MessageFragmentFragmentDoc = {'kind':'Document','definitions':[ {'kind':'FragmentDefinition','name':{'kind':'Name','value':'MessageFragment'},'typeCondition':{'kind':'NamedType','name':{'kind':'Name','value':'Message'}},'selectionSet':{'kind':'SelectionSet','selections':[ {'kind':'Field','name':{'kind':'Name','value':'id'}},{'kind':'Field','name':{'kind':'Name','value':'attachments'}},{'kind':'Field','name':{'kind':'Name','value':'broadcastId'}},{'kind':'Field','name':{'kind':'Name','value':'conversationId'}},{'kind':'Field','name':{'kind':'Name','value':'integrationId'}},{'kind':'Field','name':{'kind':'Name','value':'data'}},{'kind':'Field','name':{'kind':'Name','value':'renderedContent'}},{'kind':'Field','name':{'kind':'Name','value':'report'}},{'kind':'Field','name':{'kind':'Name','value':'failedSendAttempts'}},{'kind':'Field','name':{'kind':'Name','value':'failedDeliveryAttempts'}},{'kind':'Field','name':{'kind':'Name','value':'lastDeliveryFailureAt'}},{'kind':'Field','name':{'kind':'Name','value':'lastSendFailureAt'}},{'kind':'Field','name':{'kind':'Name','value':'failureReason'}},{'kind':'Field','name':{'kind':'Name','value':'unsubscribedAt'}},{'kind':'Field','name':{'kind':'Name','value':'firstClickedAt'}},{'kind':'Field','name':{'kind':'Name','value':'complainedAt'}},{'kind':'Field','name':{'kind':'Name','value':'failedAt'}},{'kind':'Field','name':{'kind':'Name','value':'sentAt'}},{'kind':'Field','name':{'kind':'Name','value':'deliveredAt'}},{'kind':'Field','name':{'kind':'Name','value':'firstOpenedAt'}},{'kind':'Field','name':{'kind':'Name','value':'externalUid'}},{'kind':'Field','name':{'kind':'Name','value':'queuedAt'}},{'kind':'Field','name':{'kind':'Name','value':'createdAt'}},{'kind':'Field','name':{'kind':'Name','value':'updatedAt'}} ]}} ]} as unknown as DocumentNode<MessageFragmentFragment, unknown>
export const ConversationFragmentFragmentDoc = {'kind':'Document','definitions':[ {'kind':'FragmentDefinition','name':{'kind':'Name','value':'ConversationFragment'},'typeCondition':{'kind':'NamedType','name':{'kind':'Name','value':'Conversation'}},'selectionSet':{'kind':'SelectionSet','selections':[ {'kind':'Field','name':{'kind':'Name','value':'id'}},{'kind':'Field','name':{'kind':'Name','value':'workspaceId'}},{'kind':'Field','name':{'kind':'Name','value':'kind'}},{'kind':'Field','name':{'kind':'Name','value':'name'}},{'kind':'Field','name':{'kind':'Name','value':'channel'}},{'kind':'Field','name':{'kind':'Name','value':'subChannel'}},{'kind':'Field','name':{'kind':'Name','value':'environmentId'}},{'kind':'Field','name':{'kind':'Name','value':'idempotencyKey'}},{'kind':'Field','name':{'kind':'Name','value':'createdAt'}},{'kind':'Field','name':{'kind':'Name','value':'updatedAt'}},{'kind':'Field','name':{'kind':'Name','value':'messages'},'selectionSet':{'kind':'SelectionSet','selections':[ {'kind':'FragmentSpread','name':{'kind':'Name','value':'MessageFragment'}} ]}} ]}},{'kind':'FragmentDefinition','name':{'kind':'Name','value':'MessageFragment'},'typeCondition':{'kind':'NamedType','name':{'kind':'Name','value':'Message'}},'selectionSet':{'kind':'SelectionSet','selections':[ {'kind':'Field','name':{'kind':'Name','value':'id'}},{'kind':'Field','name':{'kind':'Name','value':'attachments'}},{'kind':'Field','name':{'kind':'Name','value':'broadcastId'}},{'kind':'Field','name':{'kind':'Name','value':'conversationId'}},{'kind':'Field','name':{'kind':'Name','value':'integrationId'}},{'kind':'Field','name':{'kind':'Name','value':'data'}},{'kind':'Field','name':{'kind':'Name','value':'renderedContent'}},{'kind':'Field','name':{'kind':'Name','value':'report'}},{'kind':'Field','name':{'kind':'Name','value':'failedSendAttempts'}},{'kind':'Field','name':{'kind':'Name','value':'failedDeliveryAttempts'}},{'kind':'Field','name':{'kind':'Name','value':'lastDeliveryFailureAt'}},{'kind':'Field','name':{'kind':'Name','value':'lastSendFailureAt'}},{'kind':'Field','name':{'kind':'Name','value':'failureReason'}},{'kind':'Field','name':{'kind':'Name','value':'unsubscribedAt'}},{'kind':'Field','name':{'kind':'Name','value':'firstClickedAt'}},{'kind':'Field','name':{'kind':'Name','value':'complainedAt'}},{'kind':'Field','name':{'kind':'Name','value':'failedAt'}},{'kind':'Field','name':{'kind':'Name','value':'sentAt'}},{'kind':'Field','name':{'kind':'Name','value':'deliveredAt'}},{'kind':'Field','name':{'kind':'Name','value':'firstOpenedAt'}},{'kind':'Field','name':{'kind':'Name','value':'externalUid'}},{'kind':'Field','name':{'kind':'Name','value':'queuedAt'}},{'kind':'Field','name':{'kind':'Name','value':'createdAt'}},{'kind':'Field','name':{'kind':'Name','value':'updatedAt'}} ]}} ]} as unknown as DocumentNode<ConversationFragmentFragment, unknown>
export const ProductVariantReleaseFragmentFragmentDoc = {'kind':'Document','definitions':[ {'kind':'FragmentDefinition','name':{'kind':'Name','value':'ProductVariantReleaseFragment'},'typeCondition':{'kind':'NamedType','name':{'kind':'Name','value':'ProductVariantRelease'}},'selectionSet':{'kind':'SelectionSet','selections':[ {'kind':'Field','name':{'kind':'Name','value':'id'}},{'kind':'Field','name':{'kind':'Name','value':'productVariantId'}},{'kind':'Field','name':{'kind':'Name','value':'versionName'}},{'kind':'Field','name':{'kind':'Name','value':'versionNumber'}},{'kind':'Field','name':{'kind':'Name','value':'releaseNotes'}},{'kind':'Field','name':{'kind':'Name','value':'createdAt'}},{'kind':'Field','name':{'kind':'Name','value':'updatedAt'}} ]}} ]} as unknown as DocumentNode<ProductVariantReleaseFragmentFragment, unknown>
export const AddItemToCartDocument = {'kind':'Document','definitions':[ {'kind':'OperationDefinition','operation':'mutation','name':{'kind':'Name','value':'AddItemToCart'},'variableDefinitions':[ {'kind':'VariableDefinition','variable':{'kind':'Variable','name':{'kind':'Name','value':'input'}},'type':{'kind':'NonNullType','type':{'kind':'NamedType','name':{'kind':'Name','value':'AddItemToCartInput'}}}} ],'selectionSet':{'kind':'SelectionSet','selections':[ {'kind':'Field','name':{'kind':'Name','value':'addItemToCart'},'arguments':[ {'kind':'Argument','name':{'kind':'Name','value':'input'},'value':{'kind':'Variable','name':{'kind':'Name','value':'input'}}} ],'selectionSet':{'kind':'SelectionSet','selections':[ {'kind':'FragmentSpread','name':{'kind':'Name','value':'CartFragment'}} ]}} ]}},{'kind':'FragmentDefinition','name':{'kind':'Name','value':'ItemFragment'},'typeCondition':{'kind':'NamedType','name':{'kind':'Name','value':'Item'}},'selectionSet':{'kind':'SelectionSet','selections':[ {'kind':'Field','name':{'kind':'Name','value':'id'}},{'kind':'Field','name':{'kind':'Name','value':'name'}},{'kind':'Field','name':{'kind':'Name','value':'identifier'}},{'kind':'Field','name':{'kind':'Name','value':'description'}},{'kind':'Field','name':{'kind':'Name','value':'createdAt'}},{'kind':'Field','name':{'kind':'Name','value':'updatedAt'}},{'kind':'Field','name':{'kind':'Name','value':'pricings'},'selectionSet':{'kind':'SelectionSet','selections':[ {'kind':'Field','name':{'kind':'Name','value':'id'}},{'kind':'Field','name':{'kind':'Name','value':'kind'}},{'kind':'Field','name':{'kind':'Name','value':'amount'}},{'kind':'Field','name':{'kind':'Name','value':'originalAmount'}},{'kind':'Field','name':{'kind':'Name','value':'isRecurring'}},{'kind':'Field','name':{'kind':'Name','value':'recurringInterval'}},{'kind':'Field','name':{'kind':'Name','value':'recurringIntervalUnit'}},{'kind':'Field','name':{'kind':'Name','value':'appleProductIdentifier'}},{'kind':'Field','name':{'kind':'Name','value':'googleProductIdentifier'}},{'kind':'Field','name':{'kind':'Name','value':'currencyCode'}},{'kind':'Field','name':{'kind':'Name','value':'createdAt'}},{'kind':'Field','name':{'kind':'Name','value':'updatedAt'}} ]}} ]}},{'kind':'FragmentDefinition','name':{'kind':'Name','value':'CartFragment'},'typeCondition':{'kind':'NamedType','name':{'kind':'Name','value':'Order'}},'selectionSet':{'kind':'SelectionSet','selections':[ {'kind':'Field','name':{'kind':'Name','value':'id'}},{'kind':'Field','name':{'kind':'Name','value':'status'}},{'kind':'Field','name':{'kind':'Name','value':'subtotal'}},{'kind':'Field','name':{'kind':'Name','value':'discount'}},{'kind':'Field','name':{'kind':'Name','value':'tax'}},{'kind':'Field','name':{'kind':'Name','value':'total'}},{'kind':'Field','name':{'kind':'Name','value':'gatewayMeta'}},{'kind':'Field','name':{'kind':'Name','value':'currencyCode'}},{'kind':'Field','name':{'kind':'Name','value':'orderItems'},'selectionSet':{'kind':'SelectionSet','selections':[ {'kind':'Field','name':{'kind':'Name','value':'id'}},{'kind':'Field','name':{'kind':'Name','value':'quantity'}},{'kind':'Field','name':{'kind':'Name','value':'unitPrice'}},{'kind':'Field','name':{'kind':'Name','value':'subtotal'}},{'kind':'Field','name':{'kind':'Name','value':'discount'}},{'kind':'Field','name':{'kind':'Name','value':'tax'}},{'kind':'Field','name':{'kind':'Name','value':'total'}},{'kind':'Field','name':{'kind':'Name','value':'custom'}},{'kind':'Field','name':{'kind':'Name','value':'currencyCode'}},{'kind':'Field','name':{'kind':'Name','value':'item'},'selectionSet':{'kind':'SelectionSet','selections':[ {'kind':'FragmentSpread','name':{'kind':'Name','value':'ItemFragment'}} ]}} ]}},{'kind':'Field','name':{'kind':'Name','value':'couponRedemptions'},'selectionSet':{'kind':'SelectionSet','selections':[ {'kind':'Field','name':{'kind':'Name','value':'coupon'},'selectionSet':{'kind':'SelectionSet','selections':[ {'kind':'Field','name':{'kind':'Name','value':'name'}},{'kind':'Field','name':{'kind':'Name','value':'identifier'}},{'kind':'Field','name':{'kind':'Name','value':'discountType'}},{'kind':'Field','name':{'kind':'Name','value':'discountAmount'}},{'kind':'Field','name':{'kind':'Name','value':'currencyCode'}},{'kind':'Field','name':{'kind':'Name','value':'expiresAt'}} ]}} ]}} ]}} ]} as unknown as DocumentNode<AddItemToCartMutation, AddItemToCartMutationVariables>
export const ApplyCouponToCartDocument = {'kind':'Document','definitions':[ {'kind':'OperationDefinition','operation':'mutation','name':{'kind':'Name','value':'ApplyCouponToCart'},'variableDefinitions':[ {'kind':'VariableDefinition','variable':{'kind':'Variable','name':{'kind':'Name','value':'input'}},'type':{'kind':'NonNullType','type':{'kind':'NamedType','name':{'kind':'Name','value':'ApplyCouponToCartInput'}}}} ],'selectionSet':{'kind':'SelectionSet','selections':[ {'kind':'Field','name':{'kind':'Name','value':'applyCouponToCart'},'arguments':[ {'kind':'Argument','name':{'kind':'Name','value':'input'},'value':{'kind':'Variable','name':{'kind':'Name','value':'input'}}} ],'selectionSet':{'kind':'SelectionSet','selections':[ {'kind':'FragmentSpread','name':{'kind':'Name','value':'CartFragment'}} ]}} ]}},{'kind':'FragmentDefinition','name':{'kind':'Name','value':'ItemFragment'},'typeCondition':{'kind':'NamedType','name':{'kind':'Name','value':'Item'}},'selectionSet':{'kind':'SelectionSet','selections':[ {'kind':'Field','name':{'kind':'Name','value':'id'}},{'kind':'Field','name':{'kind':'Name','value':'name'}},{'kind':'Field','name':{'kind':'Name','value':'identifier'}},{'kind':'Field','name':{'kind':'Name','value':'description'}},{'kind':'Field','name':{'kind':'Name','value':'createdAt'}},{'kind':'Field','name':{'kind':'Name','value':'updatedAt'}},{'kind':'Field','name':{'kind':'Name','value':'pricings'},'selectionSet':{'kind':'SelectionSet','selections':[ {'kind':'Field','name':{'kind':'Name','value':'id'}},{'kind':'Field','name':{'kind':'Name','value':'kind'}},{'kind':'Field','name':{'kind':'Name','value':'amount'}},{'kind':'Field','name':{'kind':'Name','value':'originalAmount'}},{'kind':'Field','name':{'kind':'Name','value':'isRecurring'}},{'kind':'Field','name':{'kind':'Name','value':'recurringInterval'}},{'kind':'Field','name':{'kind':'Name','value':'recurringIntervalUnit'}},{'kind':'Field','name':{'kind':'Name','value':'appleProductIdentifier'}},{'kind':'Field','name':{'kind':'Name','value':'googleProductIdentifier'}},{'kind':'Field','name':{'kind':'Name','value':'currencyCode'}},{'kind':'Field','name':{'kind':'Name','value':'createdAt'}},{'kind':'Field','name':{'kind':'Name','value':'updatedAt'}} ]}} ]}},{'kind':'FragmentDefinition','name':{'kind':'Name','value':'CartFragment'},'typeCondition':{'kind':'NamedType','name':{'kind':'Name','value':'Order'}},'selectionSet':{'kind':'SelectionSet','selections':[ {'kind':'Field','name':{'kind':'Name','value':'id'}},{'kind':'Field','name':{'kind':'Name','value':'status'}},{'kind':'Field','name':{'kind':'Name','value':'subtotal'}},{'kind':'Field','name':{'kind':'Name','value':'discount'}},{'kind':'Field','name':{'kind':'Name','value':'tax'}},{'kind':'Field','name':{'kind':'Name','value':'total'}},{'kind':'Field','name':{'kind':'Name','value':'gatewayMeta'}},{'kind':'Field','name':{'kind':'Name','value':'currencyCode'}},{'kind':'Field','name':{'kind':'Name','value':'orderItems'},'selectionSet':{'kind':'SelectionSet','selections':[ {'kind':'Field','name':{'kind':'Name','value':'id'}},{'kind':'Field','name':{'kind':'Name','value':'quantity'}},{'kind':'Field','name':{'kind':'Name','value':'unitPrice'}},{'kind':'Field','name':{'kind':'Name','value':'subtotal'}},{'kind':'Field','name':{'kind':'Name','value':'discount'}},{'kind':'Field','name':{'kind':'Name','value':'tax'}},{'kind':'Field','name':{'kind':'Name','value':'total'}},{'kind':'Field','name':{'kind':'Name','value':'custom'}},{'kind':'Field','name':{'kind':'Name','value':'currencyCode'}},{'kind':'Field','name':{'kind':'Name','value':'item'},'selectionSet':{'kind':'SelectionSet','selections':[ {'kind':'FragmentSpread','name':{'kind':'Name','value':'ItemFragment'}} ]}} ]}},{'kind':'Field','name':{'kind':'Name','value':'couponRedemptions'},'selectionSet':{'kind':'SelectionSet','selections':[ {'kind':'Field','name':{'kind':'Name','value':'coupon'},'selectionSet':{'kind':'SelectionSet','selections':[ {'kind':'Field','name':{'kind':'Name','value':'name'}},{'kind':'Field','name':{'kind':'Name','value':'identifier'}},{'kind':'Field','name':{'kind':'Name','value':'discountType'}},{'kind':'Field','name':{'kind':'Name','value':'discountAmount'}},{'kind':'Field','name':{'kind':'Name','value':'currencyCode'}},{'kind':'Field','name':{'kind':'Name','value':'expiresAt'}} ]}} ]}} ]}} ]} as unknown as DocumentNode<ApplyCouponToCartMutation, ApplyCouponToCartMutationVariables>
export const AssetDocument = {'kind':'Document','definitions':[ {'kind':'OperationDefinition','operation':'query','name':{'kind':'Name','value':'Asset'},'variableDefinitions':[ {'kind':'VariableDefinition','variable':{'kind':'Variable','name':{'kind':'Name','value':'id'}},'type':{'kind':'NonNullType','type':{'kind':'NamedType','name':{'kind':'Name','value':'UUID'}}}} ],'selectionSet':{'kind':'SelectionSet','selections':[ {'kind':'Field','name':{'kind':'Name','value':'asset'},'arguments':[ {'kind':'Argument','name':{'kind':'Name','value':'id'},'value':{'kind':'Variable','name':{'kind':'Name','value':'id'}}} ],'selectionSet':{'kind':'SelectionSet','selections':[ {'kind':'FragmentSpread','name':{'kind':'Name','value':'AssetFragment'}} ]}} ]}},{'kind':'FragmentDefinition','name':{'kind':'Name','value':'AssetFragment'},'typeCondition':{'kind':'NamedType','name':{'kind':'Name','value':'Asset'}},'selectionSet':{'kind':'SelectionSet','selections':[ {'kind':'Field','name':{'kind':'Name','value':'attributeId'}},{'kind':'Field','name':{'kind':'Name','value':'createdAt'}},{'kind':'Field','name':{'kind':'Name','value':'data'}},{'kind':'Field','name':{'kind':'Name','value':'id'}},{'kind':'Field','name':{'kind':'Name','value':'mimeType'}},{'kind':'Field','name':{'kind':'Name','value':'name'}},{'kind':'Field','name':{'kind':'Name','value':'processingStatus'}},{'kind':'Field','name':{'kind':'Name','value':'resourceId'}},{'kind':'Field','name':{'kind':'Name','value':'size'}},{'kind':'Field','name':{'kind':'Name','value':'storageProviderId'}},{'kind':'Field','name':{'kind':'Name','value':'updatedAt'}},{'kind':'Field','name':{'kind':'Name','value':'uploadStatus'}},{'kind':'Field','name':{'kind':'Name','value':'uploaderId'}},{'kind':'Field','name':{'kind':'Name','value':'url'}},{'kind':'Field','name':{'kind':'Name','value':'workspaceId'}} ]}} ]} as unknown as DocumentNode<AssetQuery, AssetQueryVariables>
export const ConversationsListDocument = {'kind':'Document','definitions':[ {'kind':'OperationDefinition','operation':'query','name':{'kind':'Name','value':'ConversationsList'},'variableDefinitions':[ {'kind':'VariableDefinition','variable':{'kind':'Variable','name':{'kind':'Name','value':'filter'}},'type':{'kind':'NamedType','name':{'kind':'Name','value':'JSON'}}},{'kind':'VariableDefinition','variable':{'kind':'Variable','name':{'kind':'Name','value':'limit'}},'type':{'kind':'NamedType','name':{'kind':'Name','value':'Int'}}},{'kind':'VariableDefinition','variable':{'kind':'Variable','name':{'kind':'Name','value':'order'}},'type':{'kind':'ListType','type':{'kind':'NonNullType','type':{'kind':'NamedType','name':{'kind':'Name','value':'JSON'}}}}},{'kind':'VariableDefinition','variable':{'kind':'Variable','name':{'kind':'Name','value':'page'}},'type':{'kind':'NamedType','name':{'kind':'Name','value':'Int'}}} ],'selectionSet':{'kind':'SelectionSet','selections':[ {'kind':'Field','name':{'kind':'Name','value':'conversationsList'},'arguments':[ {'kind':'Argument','name':{'kind':'Name','value':'filter'},'value':{'kind':'Variable','name':{'kind':'Name','value':'filter'}}},{'kind':'Argument','name':{'kind':'Name','value':'limit'},'value':{'kind':'Variable','name':{'kind':'Name','value':'limit'}}},{'kind':'Argument','name':{'kind':'Name','value':'order'},'value':{'kind':'Variable','name':{'kind':'Name','value':'order'}}},{'kind':'Argument','name':{'kind':'Name','value':'page'},'value':{'kind':'Variable','name':{'kind':'Name','value':'page'}}} ],'selectionSet':{'kind':'SelectionSet','selections':[ {'kind':'FragmentSpread','name':{'kind':'Name','value':'ConversationFragment'}} ]}} ]}},{'kind':'FragmentDefinition','name':{'kind':'Name','value':'MessageFragment'},'typeCondition':{'kind':'NamedType','name':{'kind':'Name','value':'Message'}},'selectionSet':{'kind':'SelectionSet','selections':[ {'kind':'Field','name':{'kind':'Name','value':'id'}},{'kind':'Field','name':{'kind':'Name','value':'attachments'}},{'kind':'Field','name':{'kind':'Name','value':'broadcastId'}},{'kind':'Field','name':{'kind':'Name','value':'conversationId'}},{'kind':'Field','name':{'kind':'Name','value':'integrationId'}},{'kind':'Field','name':{'kind':'Name','value':'data'}},{'kind':'Field','name':{'kind':'Name','value':'renderedContent'}},{'kind':'Field','name':{'kind':'Name','value':'report'}},{'kind':'Field','name':{'kind':'Name','value':'failedSendAttempts'}},{'kind':'Field','name':{'kind':'Name','value':'failedDeliveryAttempts'}},{'kind':'Field','name':{'kind':'Name','value':'lastDeliveryFailureAt'}},{'kind':'Field','name':{'kind':'Name','value':'lastSendFailureAt'}},{'kind':'Field','name':{'kind':'Name','value':'failureReason'}},{'kind':'Field','name':{'kind':'Name','value':'unsubscribedAt'}},{'kind':'Field','name':{'kind':'Name','value':'firstClickedAt'}},{'kind':'Field','name':{'kind':'Name','value':'complainedAt'}},{'kind':'Field','name':{'kind':'Name','value':'failedAt'}},{'kind':'Field','name':{'kind':'Name','value':'sentAt'}},{'kind':'Field','name':{'kind':'Name','value':'deliveredAt'}},{'kind':'Field','name':{'kind':'Name','value':'firstOpenedAt'}},{'kind':'Field','name':{'kind':'Name','value':'externalUid'}},{'kind':'Field','name':{'kind':'Name','value':'queuedAt'}},{'kind':'Field','name':{'kind':'Name','value':'createdAt'}},{'kind':'Field','name':{'kind':'Name','value':'updatedAt'}} ]}},{'kind':'FragmentDefinition','name':{'kind':'Name','value':'ConversationFragment'},'typeCondition':{'kind':'NamedType','name':{'kind':'Name','value':'Conversation'}},'selectionSet':{'kind':'SelectionSet','selections':[ {'kind':'Field','name':{'kind':'Name','value':'id'}},{'kind':'Field','name':{'kind':'Name','value':'workspaceId'}},{'kind':'Field','name':{'kind':'Name','value':'kind'}},{'kind':'Field','name':{'kind':'Name','value':'name'}},{'kind':'Field','name':{'kind':'Name','value':'channel'}},{'kind':'Field','name':{'kind':'Name','value':'subChannel'}},{'kind':'Field','name':{'kind':'Name','value':'environmentId'}},{'kind':'Field','name':{'kind':'Name','value':'idempotencyKey'}},{'kind':'Field','name':{'kind':'Name','value':'createdAt'}},{'kind':'Field','name':{'kind':'Name','value':'updatedAt'}},{'kind':'Field','name':{'kind':'Name','value':'messages'},'selectionSet':{'kind':'SelectionSet','selections':[ {'kind':'FragmentSpread','name':{'kind':'Name','value':'MessageFragment'}} ]}} ]}} ]} as unknown as DocumentNode<ConversationsListQuery, ConversationsListQueryVariables>
export const FetchCartDocument = {'kind':'Document','definitions':[ {'kind':'OperationDefinition','operation':'query','name':{'kind':'Name','value':'FetchCart'},'variableDefinitions':[ {'kind':'VariableDefinition','variable':{'kind':'Variable','name':{'kind':'Name','value':'input'}},'type':{'kind':'NonNullType','type':{'kind':'NamedType','name':{'kind':'Name','value':'FetchCartInput'}}}} ],'selectionSet':{'kind':'SelectionSet','selections':[ {'kind':'Field','name':{'kind':'Name','value':'fetchCart'},'arguments':[ {'kind':'Argument','name':{'kind':'Name','value':'input'},'value':{'kind':'Variable','name':{'kind':'Name','value':'input'}}} ],'selectionSet':{'kind':'SelectionSet','selections':[ {'kind':'FragmentSpread','name':{'kind':'Name','value':'CartFragment'}} ]}} ]}},{'kind':'FragmentDefinition','name':{'kind':'Name','value':'ItemFragment'},'typeCondition':{'kind':'NamedType','name':{'kind':'Name','value':'Item'}},'selectionSet':{'kind':'SelectionSet','selections':[ {'kind':'Field','name':{'kind':'Name','value':'id'}},{'kind':'Field','name':{'kind':'Name','value':'name'}},{'kind':'Field','name':{'kind':'Name','value':'identifier'}},{'kind':'Field','name':{'kind':'Name','value':'description'}},{'kind':'Field','name':{'kind':'Name','value':'createdAt'}},{'kind':'Field','name':{'kind':'Name','value':'updatedAt'}},{'kind':'Field','name':{'kind':'Name','value':'pricings'},'selectionSet':{'kind':'SelectionSet','selections':[ {'kind':'Field','name':{'kind':'Name','value':'id'}},{'kind':'Field','name':{'kind':'Name','value':'kind'}},{'kind':'Field','name':{'kind':'Name','value':'amount'}},{'kind':'Field','name':{'kind':'Name','value':'originalAmount'}},{'kind':'Field','name':{'kind':'Name','value':'isRecurring'}},{'kind':'Field','name':{'kind':'Name','value':'recurringInterval'}},{'kind':'Field','name':{'kind':'Name','value':'recurringIntervalUnit'}},{'kind':'Field','name':{'kind':'Name','value':'appleProductIdentifier'}},{'kind':'Field','name':{'kind':'Name','value':'googleProductIdentifier'}},{'kind':'Field','name':{'kind':'Name','value':'currencyCode'}},{'kind':'Field','name':{'kind':'Name','value':'createdAt'}},{'kind':'Field','name':{'kind':'Name','value':'updatedAt'}} ]}} ]}},{'kind':'FragmentDefinition','name':{'kind':'Name','value':'CartFragment'},'typeCondition':{'kind':'NamedType','name':{'kind':'Name','value':'Order'}},'selectionSet':{'kind':'SelectionSet','selections':[ {'kind':'Field','name':{'kind':'Name','value':'id'}},{'kind':'Field','name':{'kind':'Name','value':'status'}},{'kind':'Field','name':{'kind':'Name','value':'subtotal'}},{'kind':'Field','name':{'kind':'Name','value':'discount'}},{'kind':'Field','name':{'kind':'Name','value':'tax'}},{'kind':'Field','name':{'kind':'Name','value':'total'}},{'kind':'Field','name':{'kind':'Name','value':'gatewayMeta'}},{'kind':'Field','name':{'kind':'Name','value':'currencyCode'}},{'kind':'Field','name':{'kind':'Name','value':'orderItems'},'selectionSet':{'kind':'SelectionSet','selections':[ {'kind':'Field','name':{'kind':'Name','value':'id'}},{'kind':'Field','name':{'kind':'Name','value':'quantity'}},{'kind':'Field','name':{'kind':'Name','value':'unitPrice'}},{'kind':'Field','name':{'kind':'Name','value':'subtotal'}},{'kind':'Field','name':{'kind':'Name','value':'discount'}},{'kind':'Field','name':{'kind':'Name','value':'tax'}},{'kind':'Field','name':{'kind':'Name','value':'total'}},{'kind':'Field','name':{'kind':'Name','value':'custom'}},{'kind':'Field','name':{'kind':'Name','value':'currencyCode'}},{'kind':'Field','name':{'kind':'Name','value':'item'},'selectionSet':{'kind':'SelectionSet','selections':[ {'kind':'FragmentSpread','name':{'kind':'Name','value':'ItemFragment'}} ]}} ]}},{'kind':'Field','name':{'kind':'Name','value':'couponRedemptions'},'selectionSet':{'kind':'SelectionSet','selections':[ {'kind':'Field','name':{'kind':'Name','value':'coupon'},'selectionSet':{'kind':'SelectionSet','selections':[ {'kind':'Field','name':{'kind':'Name','value':'name'}},{'kind':'Field','name':{'kind':'Name','value':'identifier'}},{'kind':'Field','name':{'kind':'Name','value':'discountType'}},{'kind':'Field','name':{'kind':'Name','value':'discountAmount'}},{'kind':'Field','name':{'kind':'Name','value':'currencyCode'}},{'kind':'Field','name':{'kind':'Name','value':'expiresAt'}} ]}} ]}} ]}} ]} as unknown as DocumentNode<FetchCartQuery, FetchCartQueryVariables>
export const FetchContactsDocument = {'kind':'Document','definitions':[ {'kind':'OperationDefinition','operation':'query','name':{'kind':'Name','value':'FetchContacts'},'variableDefinitions':[ {'kind':'VariableDefinition','variable':{'kind':'Variable','name':{'kind':'Name','value':'input'}},'type':{'kind':'NonNullType','type':{'kind':'NamedType','name':{'kind':'Name','value':'FetchContactsInput'}}}} ],'selectionSet':{'kind':'SelectionSet','selections':[ {'kind':'Field','name':{'kind':'Name','value':'fetchContacts'},'arguments':[ {'kind':'Argument','name':{'kind':'Name','value':'input'},'value':{'kind':'Variable','name':{'kind':'Name','value':'input'}}} ],'selectionSet':{'kind':'SelectionSet','selections':[ {'kind':'Field','name':{'kind':'Name','value':'contacts'},'selectionSet':{'kind':'SelectionSet','selections':[ {'kind':'FragmentSpread','name':{'kind':'Name','value':'ContactFragment'}} ]}} ]}} ]}},{'kind':'FragmentDefinition','name':{'kind':'Name','value':'ContactFragment'},'typeCondition':{'kind':'NamedType','name':{'kind':'Name','value':'Contact'}},'selectionSet':{'kind':'SelectionSet','selections':[ {'kind':'Field','name':{'kind':'Name','value':'id'}},{'kind':'Field','name':{'kind':'Name','value':'accountId'}},{'kind':'Field','name':{'kind':'Name','value':'name'}},{'kind':'Field','name':{'kind':'Name','value':'kind'}},{'kind':'Field','name':{'kind':'Name','value':'value'}},{'kind':'Field','name':{'kind':'Name','value':'unverifiedValue'}},{'kind':'Field','name':{'kind':'Name','value':'verifiedAt'}},{'kind':'Field','name':{'kind':'Name','value':'status'}},{'kind':'Field','name':{'kind':'Name','value':'tag'}},{'kind':'Field','name':{'kind':'Name','value':'createdAt'}},{'kind':'Field','name':{'kind':'Name','value':'updatedAt'}} ]}} ]} as unknown as DocumentNode<FetchContactsQuery, FetchContactsQueryVariables>
export const FetchInAppChatConversationDocument = {'kind':'Document','definitions':[ {'kind':'OperationDefinition','operation':'query','name':{'kind':'Name','value':'FetchInAppChatConversation'},'variableDefinitions':[ {'kind':'VariableDefinition','variable':{'kind':'Variable','name':{'kind':'Name','value':'identityId'}},'type':{'kind':'NonNullType','type':{'kind':'NamedType','name':{'kind':'Name','value':'UUID'}}}},{'kind':'VariableDefinition','variable':{'kind':'Variable','name':{'kind':'Name','value':'conversationId'}},'type':{'kind':'NonNullType','type':{'kind':'NamedType','name':{'kind':'Name','value':'UUID'}}}} ],'selectionSet':{'kind':'SelectionSet','selections':[ {'kind':'Field','name':{'kind':'Name','value':'fetchInAppChatConversation'},'arguments':[ {'kind':'Argument','name':{'kind':'Name','value':'input'},'value':{'kind':'ObjectValue','fields':[ {'kind':'ObjectField','name':{'kind':'Name','value':'identityId'},'value':{'kind':'Variable','name':{'kind':'Name','value':'identityId'}}},{'kind':'ObjectField','name':{'kind':'Name','value':'conversationId'},'value':{'kind':'Variable','name':{'kind':'Name','value':'conversationId'}}} ]}} ],'selectionSet':{'kind':'SelectionSet','selections':[ {'kind':'FragmentSpread','name':{'kind':'Name','value':'ChatConversationSummaryFragment'}} ]}} ]}},{'kind':'FragmentDefinition','name':{'kind':'Name','value':'ChatConversationSummaryFragment'},'typeCondition':{'kind':'NamedType','name':{'kind':'Name','value':'ChatConversationSummary'}},'selectionSet':{'kind':'SelectionSet','selections':[ {'kind':'Field','name':{'kind':'Name','value':'conversationId'}},{'kind':'Field','name':{'kind':'Name','value':'category'}},{'kind':'Field','name':{'kind':'Name','value':'context'},'selectionSet':{'kind':'SelectionSet','selections':[ {'kind':'Field','name':{'kind':'Name','value':'kind'}},{'kind':'Field','name':{'kind':'Name','value':'subtype'}},{'kind':'Field','name':{'kind':'Name','value':'id'}},{'kind':'Field','name':{'kind':'Name','value':'reference'}},{'kind':'Field','name':{'kind':'Name','value':'name'}} ]}},{'kind':'Field','name':{'kind':'Name','value':'topic'},'selectionSet':{'kind':'SelectionSet','selections':[ {'kind':'Field','name':{'kind':'Name','value':'id'}},{'kind':'Field','name':{'kind':'Name','value':'label'}} ]}},{'kind':'Field','name':{'kind':'Name','value':'status'}},{'kind':'Field','name':{'kind':'Name','value':'title'}},{'kind':'Field','name':{'kind':'Name','value':'lastMessagePreview'}},{'kind':'Field','name':{'kind':'Name','value':'lastMessageAt'}},{'kind':'Field','name':{'kind':'Name','value':'lastSenderKind'}},{'kind':'Field','name':{'kind':'Name','value':'activityAt'}},{'kind':'Field','name':{'kind':'Name','value':'assignedGroups'},'selectionSet':{'kind':'SelectionSet','selections':[ {'kind':'Field','name':{'kind':'Name','value':'id'}},{'kind':'Field','name':{'kind':'Name','value':'name'}} ]}},{'kind':'Field','name':{'kind':'Name','value':'unreadCount'}} ]}} ]} as unknown as DocumentNode<FetchInAppChatConversationQuery, FetchInAppChatConversationQueryVariables>
export const FetchInAppChatConversationsDocument = {'kind':'Document','definitions':[ {'kind':'OperationDefinition','operation':'query','name':{'kind':'Name','value':'FetchInAppChatConversations'},'variableDefinitions':[ {'kind':'VariableDefinition','variable':{'kind':'Variable','name':{'kind':'Name','value':'identityId'}},'type':{'kind':'NonNullType','type':{'kind':'NamedType','name':{'kind':'Name','value':'UUID'}}}},{'kind':'VariableDefinition','variable':{'kind':'Variable','name':{'kind':'Name','value':'limit'}},'type':{'kind':'NamedType','name':{'kind':'Name','value':'Int'}}},{'kind':'VariableDefinition','variable':{'kind':'Variable','name':{'kind':'Name','value':'page'}},'type':{'kind':'NamedType','name':{'kind':'Name','value':'Int'}}},{'kind':'VariableDefinition','variable':{'kind':'Variable','name':{'kind':'Name','value':'statuses'}},'type':{'kind':'ListType','type':{'kind':'NonNullType','type':{'kind':'NamedType','name':{'kind':'Name','value':'String'}}}}},{'kind':'VariableDefinition','variable':{'kind':'Variable','name':{'kind':'Name','value':'properties'}},'type':{'kind':'NamedType','name':{'kind':'Name','value':'JSON'}}} ],'selectionSet':{'kind':'SelectionSet','selections':[ {'kind':'Field','name':{'kind':'Name','value':'fetchInAppChatConversations'},'arguments':[ {'kind':'Argument','name':{'kind':'Name','value':'input'},'value':{'kind':'ObjectValue','fields':[ {'kind':'ObjectField','name':{'kind':'Name','value':'identityId'},'value':{'kind':'Variable','name':{'kind':'Name','value':'identityId'}}},{'kind':'ObjectField','name':{'kind':'Name','value':'limit'},'value':{'kind':'Variable','name':{'kind':'Name','value':'limit'}}},{'kind':'ObjectField','name':{'kind':'Name','value':'page'},'value':{'kind':'Variable','name':{'kind':'Name','value':'page'}}},{'kind':'ObjectField','name':{'kind':'Name','value':'statuses'},'value':{'kind':'Variable','name':{'kind':'Name','value':'statuses'}}},{'kind':'ObjectField','name':{'kind':'Name','value':'properties'},'value':{'kind':'Variable','name':{'kind':'Name','value':'properties'}}} ]}} ],'selectionSet':{'kind':'SelectionSet','selections':[ {'kind':'FragmentSpread','name':{'kind':'Name','value':'ChatConversationSummaryFragment'}} ]}} ]}},{'kind':'FragmentDefinition','name':{'kind':'Name','value':'ChatConversationSummaryFragment'},'typeCondition':{'kind':'NamedType','name':{'kind':'Name','value':'ChatConversationSummary'}},'selectionSet':{'kind':'SelectionSet','selections':[ {'kind':'Field','name':{'kind':'Name','value':'conversationId'}},{'kind':'Field','name':{'kind':'Name','value':'category'}},{'kind':'Field','name':{'kind':'Name','value':'context'},'selectionSet':{'kind':'SelectionSet','selections':[ {'kind':'Field','name':{'kind':'Name','value':'kind'}},{'kind':'Field','name':{'kind':'Name','value':'subtype'}},{'kind':'Field','name':{'kind':'Name','value':'id'}},{'kind':'Field','name':{'kind':'Name','value':'reference'}},{'kind':'Field','name':{'kind':'Name','value':'name'}} ]}},{'kind':'Field','name':{'kind':'Name','value':'topic'},'selectionSet':{'kind':'SelectionSet','selections':[ {'kind':'Field','name':{'kind':'Name','value':'id'}},{'kind':'Field','name':{'kind':'Name','value':'label'}} ]}},{'kind':'Field','name':{'kind':'Name','value':'status'}},{'kind':'Field','name':{'kind':'Name','value':'title'}},{'kind':'Field','name':{'kind':'Name','value':'lastMessagePreview'}},{'kind':'Field','name':{'kind':'Name','value':'lastMessageAt'}},{'kind':'Field','name':{'kind':'Name','value':'lastSenderKind'}},{'kind':'Field','name':{'kind':'Name','value':'activityAt'}},{'kind':'Field','name':{'kind':'Name','value':'assignedGroups'},'selectionSet':{'kind':'SelectionSet','selections':[ {'kind':'Field','name':{'kind':'Name','value':'id'}},{'kind':'Field','name':{'kind':'Name','value':'name'}} ]}},{'kind':'Field','name':{'kind':'Name','value':'unreadCount'}} ]}} ]} as unknown as DocumentNode<FetchInAppChatConversationsQuery, FetchInAppChatConversationsQueryVariables>
export const FetchInAppChatMessagesDocument = {'kind':'Document','definitions':[ {'kind':'OperationDefinition','operation':'query','name':{'kind':'Name','value':'FetchInAppChatMessages'},'variableDefinitions':[ {'kind':'VariableDefinition','variable':{'kind':'Variable','name':{'kind':'Name','value':'conversationId'}},'type':{'kind':'NonNullType','type':{'kind':'NamedType','name':{'kind':'Name','value':'UUID'}}}},{'kind':'VariableDefinition','variable':{'kind':'Variable','name':{'kind':'Name','value':'limit'}},'type':{'kind':'NamedType','name':{'kind':'Name','value':'Int'}}},{'kind':'VariableDefinition','variable':{'kind':'Variable','name':{'kind':'Name','value':'page'}},'type':{'kind':'NamedType','name':{'kind':'Name','value':'Int'}}} ],'selectionSet':{'kind':'SelectionSet','selections':[ {'kind':'Field','name':{'kind':'Name','value':'fetchInAppChatMessages'},'arguments':[ {'kind':'Argument','name':{'kind':'Name','value':'input'},'value':{'kind':'ObjectValue','fields':[ {'kind':'ObjectField','name':{'kind':'Name','value':'conversationId'},'value':{'kind':'Variable','name':{'kind':'Name','value':'conversationId'}}},{'kind':'ObjectField','name':{'kind':'Name','value':'limit'},'value':{'kind':'Variable','name':{'kind':'Name','value':'limit'}}},{'kind':'ObjectField','name':{'kind':'Name','value':'page'},'value':{'kind':'Variable','name':{'kind':'Name','value':'page'}}} ]}} ],'selectionSet':{'kind':'SelectionSet','selections':[ {'kind':'Field','name':{'kind':'Name','value':'id'}},{'kind':'Field','name':{'kind':'Name','value':'conversationId'}},{'kind':'Field','name':{'kind':'Name','value':'renderedContent'}},{'kind':'Field','name':{'kind':'Name','value':'externalUid'}},{'kind':'Field','name':{'kind':'Name','value':'senderId'}},{'kind':'Field','name':{'kind':'Name','value':'aiRole'}},{'kind':'Field','name':{'kind':'Name','value':'sentAt'}},{'kind':'Field','name':{'kind':'Name','value':'createdAt'}} ]}} ]}} ]} as unknown as DocumentNode<FetchInAppChatMessagesQuery, FetchInAppChatMessagesQueryVariables>
export const FetchInAppMessagesDocument = {'kind':'Document','definitions':[ {'kind':'OperationDefinition','operation':'query','name':{'kind':'Name','value':'FetchInAppMessages'},'variableDefinitions':[ {'kind':'VariableDefinition','variable':{'kind':'Variable','name':{'kind':'Name','value':'input'}},'type':{'kind':'NonNullType','type':{'kind':'NamedType','name':{'kind':'Name','value':'FetchInAppMessagesInput'}}}} ],'selectionSet':{'kind':'SelectionSet','selections':[ {'kind':'Field','alias':{'kind':'Name','value':'messages'},'name':{'kind':'Name','value':'fetchInAppMessages'},'arguments':[ {'kind':'Argument','name':{'kind':'Name','value':'input'},'value':{'kind':'Variable','name':{'kind':'Name','value':'input'}}} ],'selectionSet':{'kind':'SelectionSet','selections':[ {'kind':'Field','name':{'kind':'Name','value':'id'}},{'kind':'Field','name':{'kind':'Name','value':'sentAt'}},{'kind':'Field','name':{'kind':'Name','value':'readAt'}},{'kind':'Field','name':{'kind':'Name','value':'renderedContent'}} ]}} ]}} ]} as unknown as DocumentNode<FetchInAppMessagesQuery, FetchInAppMessagesQueryVariables>
export const FetchInAppMessagesAggregateDocument = {'kind':'Document','definitions':[ {'kind':'OperationDefinition','operation':'query','name':{'kind':'Name','value':'FetchInAppMessagesAggregate'},'variableDefinitions':[ {'kind':'VariableDefinition','variable':{'kind':'Variable','name':{'kind':'Name','value':'input'}},'type':{'kind':'NonNullType','type':{'kind':'NamedType','name':{'kind':'Name','value':'FetchInAppMessagesAggregateInput'}}}} ],'selectionSet':{'kind':'SelectionSet','selections':[ {'kind':'Field','alias':{'kind':'Name','value':'messagesAggregate'},'name':{'kind':'Name','value':'fetchInAppMessagesAggregate'},'arguments':[ {'kind':'Argument','name':{'kind':'Name','value':'input'},'value':{'kind':'Variable','name':{'kind':'Name','value':'input'}}} ],'selectionSet':{'kind':'SelectionSet','selections':[ {'kind':'Field','name':{'kind':'Name','value':'count'}},{'kind':'Field','name':{'kind':'Name','value':'precision'}} ]}} ]}} ]} as unknown as DocumentNode<FetchInAppMessagesAggregateQuery, FetchInAppMessagesAggregateQueryVariables>
export const FetchProductVariantReleaseDocument = {'kind':'Document','definitions':[ {'kind':'OperationDefinition','operation':'query','name':{'kind':'Name','value':'FetchProductVariantRelease'},'variableDefinitions':[ {'kind':'VariableDefinition','variable':{'kind':'Variable','name':{'kind':'Name','value':'input'}},'type':{'kind':'NonNullType','type':{'kind':'NamedType','name':{'kind':'Name','value':'FetchProductVariantReleaseInput'}}}} ],'selectionSet':{'kind':'SelectionSet','selections':[ {'kind':'Field','alias':{'kind':'Name','value':'productVariantRelease'},'name':{'kind':'Name','value':'fetchProductVariantRelease'},'arguments':[ {'kind':'Argument','name':{'kind':'Name','value':'input'},'value':{'kind':'Variable','name':{'kind':'Name','value':'input'}}} ],'selectionSet':{'kind':'SelectionSet','selections':[ {'kind':'FragmentSpread','name':{'kind':'Name','value':'ProductVariantReleaseFragment'}} ]}} ]}},{'kind':'FragmentDefinition','name':{'kind':'Name','value':'ProductVariantReleaseFragment'},'typeCondition':{'kind':'NamedType','name':{'kind':'Name','value':'ProductVariantRelease'}},'selectionSet':{'kind':'SelectionSet','selections':[ {'kind':'Field','name':{'kind':'Name','value':'id'}},{'kind':'Field','name':{'kind':'Name','value':'productVariantId'}},{'kind':'Field','name':{'kind':'Name','value':'versionName'}},{'kind':'Field','name':{'kind':'Name','value':'versionNumber'}},{'kind':'Field','name':{'kind':'Name','value':'releaseNotes'}},{'kind':'Field','name':{'kind':'Name','value':'createdAt'}},{'kind':'Field','name':{'kind':'Name','value':'updatedAt'}} ]}} ]} as unknown as DocumentNode<FetchProductVariantReleaseQuery, FetchProductVariantReleaseQueryVariables>
export const FetchProductVariantReleaseRuleDocument = {'kind':'Document','definitions':[ {'kind':'OperationDefinition','operation':'query','name':{'kind':'Name','value':'FetchProductVariantReleaseRule'},'variableDefinitions':[ {'kind':'VariableDefinition','variable':{'kind':'Variable','name':{'kind':'Name','value':'input'}},'type':{'kind':'NonNullType','type':{'kind':'NamedType','name':{'kind':'Name','value':'FetchProductVariantReleaseRuleInput'}}}} ],'selectionSet':{'kind':'SelectionSet','selections':[ {'kind':'Field','alias':{'kind':'Name','value':'productVariantReleaseRule'},'name':{'kind':'Name','value':'fetchProductVariantReleaseRule'},'arguments':[ {'kind':'Argument','name':{'kind':'Name','value':'input'},'value':{'kind':'Variable','name':{'kind':'Name','value':'input'}}} ],'selectionSet':{'kind':'SelectionSet','selections':[ {'kind':'Field','name':{'kind':'Name','value':'id'}},{'kind':'Field','name':{'kind':'Name','value':'productVariantId'}},{'kind':'Field','name':{'kind':'Name','value':'minimumReleaseId'}},{'kind':'Field','name':{'kind':'Name','value':'recommendedReleaseId'}},{'kind':'Field','name':{'kind':'Name','value':'latestReleaseId'}},{'kind':'Field','name':{'kind':'Name','value':'autoRecommendNewReleases'}},{'kind':'Field','name':{'kind':'Name','value':'createdAt'}},{'kind':'Field','name':{'kind':'Name','value':'updatedAt'}},{'kind':'Field','name':{'kind':'Name','value':'minimumRelease'},'selectionSet':{'kind':'SelectionSet','selections':[ {'kind':'FragmentSpread','name':{'kind':'Name','value':'ProductVariantReleaseFragment'}} ]}},{'kind':'Field','name':{'kind':'Name','value':'recommendedRelease'},'selectionSet':{'kind':'SelectionSet','selections':[ {'kind':'FragmentSpread','name':{'kind':'Name','value':'ProductVariantReleaseFragment'}} ]}},{'kind':'Field','name':{'kind':'Name','value':'latestRelease'},'selectionSet':{'kind':'SelectionSet','selections':[ {'kind':'FragmentSpread','name':{'kind':'Name','value':'ProductVariantReleaseFragment'}} ]}} ]}} ]}},{'kind':'FragmentDefinition','name':{'kind':'Name','value':'ProductVariantReleaseFragment'},'typeCondition':{'kind':'NamedType','name':{'kind':'Name','value':'ProductVariantRelease'}},'selectionSet':{'kind':'SelectionSet','selections':[ {'kind':'Field','name':{'kind':'Name','value':'id'}},{'kind':'Field','name':{'kind':'Name','value':'productVariantId'}},{'kind':'Field','name':{'kind':'Name','value':'versionName'}},{'kind':'Field','name':{'kind':'Name','value':'versionNumber'}},{'kind':'Field','name':{'kind':'Name','value':'releaseNotes'}},{'kind':'Field','name':{'kind':'Name','value':'createdAt'}},{'kind':'Field','name':{'kind':'Name','value':'updatedAt'}} ]}} ]} as unknown as DocumentNode<FetchProductVariantReleaseRuleQuery, FetchProductVariantReleaseRuleQueryVariables>
export const FetchRecordDocument = {'kind':'Document','definitions':[ {'kind':'OperationDefinition','operation':'query','name':{'kind':'Name','value':'FetchRecord'},'variableDefinitions':[ {'kind':'VariableDefinition','variable':{'kind':'Variable','name':{'kind':'Name','value':'input'}},'type':{'kind':'NonNullType','type':{'kind':'NamedType','name':{'kind':'Name','value':'FetchRecordInput'}}}} ],'selectionSet':{'kind':'SelectionSet','selections':[ {'kind':'Field','name':{'kind':'Name','value':'fetchRecord'},'arguments':[ {'kind':'Argument','name':{'kind':'Name','value':'input'},'value':{'kind':'Variable','name':{'kind':'Name','value':'input'}}} ]} ]}} ]} as unknown as DocumentNode<FetchRecordQuery, FetchRecordQueryVariables>
export const FetchStoredPreferencesDocument = {'kind':'Document','definitions':[ {'kind':'OperationDefinition','operation':'query','name':{'kind':'Name','value':'FetchStoredPreferences'},'variableDefinitions':[ {'kind':'VariableDefinition','variable':{'kind':'Variable','name':{'kind':'Name','value':'input'}},'type':{'kind':'NonNullType','type':{'kind':'NamedType','name':{'kind':'Name','value':'FetchStoredPreferencesInput'}}}} ],'selectionSet':{'kind':'SelectionSet','selections':[ {'kind':'Field','name':{'kind':'Name','value':'fetchStoredPreferences'},'arguments':[ {'kind':'Argument','name':{'kind':'Name','value':'input'},'value':{'kind':'Variable','name':{'kind':'Name','value':'input'}}} ],'selectionSet':{'kind':'SelectionSet','selections':[ {'kind':'Field','name':{'kind':'Name','value':'preferenceData'}} ]}} ]}} ]} as unknown as DocumentNode<FetchStoredPreferencesQuery, FetchStoredPreferencesQueryVariables>
export const IdentifyAccountDocument = {'kind':'Document','definitions':[ {'kind':'OperationDefinition','operation':'mutation','name':{'kind':'Name','value':'IdentifyAccount'},'variableDefinitions':[ {'kind':'VariableDefinition','variable':{'kind':'Variable','name':{'kind':'Name','value':'input'}},'type':{'kind':'NonNullType','type':{'kind':'NamedType','name':{'kind':'Name','value':'IdentifyAccountInput'}}}} ],'selectionSet':{'kind':'SelectionSet','selections':[ {'kind':'Field','name':{'kind':'Name','value':'identifyAccount'},'arguments':[ {'kind':'Argument','name':{'kind':'Name','value':'input'},'value':{'kind':'Variable','name':{'kind':'Name','value':'input'}}} ],'selectionSet':{'kind':'SelectionSet','selections':[ {'kind':'Field','name':{'kind':'Name','value':'id'}} ]}} ]}} ]} as unknown as DocumentNode<IdentifyAccountMutation, IdentifyAccountMutationVariables>
export const InvokeAiAgentDocument = {'kind':'Document','definitions':[ {'kind':'OperationDefinition','operation':'query','name':{'kind':'Name','value':'InvokeAiAgent'},'variableDefinitions':[ {'kind':'VariableDefinition','variable':{'kind':'Variable','name':{'kind':'Name','value':'input'}},'type':{'kind':'NonNullType','type':{'kind':'NamedType','name':{'kind':'Name','value':'InvokeAiAgentInput'}}}} ],'selectionSet':{'kind':'SelectionSet','selections':[ {'kind':'Field','name':{'kind':'Name','value':'invokeAiAgent'},'arguments':[ {'kind':'Argument','name':{'kind':'Name','value':'input'},'value':{'kind':'Variable','name':{'kind':'Name','value':'input'}}} ],'selectionSet':{'kind':'SelectionSet','selections':[ {'kind':'Field','name':{'kind':'Name','value':'conversationId'}},{'kind':'Field','name':{'kind':'Name','value':'messages'},'selectionSet':{'kind':'SelectionSet','selections':[ {'kind':'FragmentSpread','name':{'kind':'Name','value':'MessageFragment'}} ]}} ]}} ]}},{'kind':'FragmentDefinition','name':{'kind':'Name','value':'MessageFragment'},'typeCondition':{'kind':'NamedType','name':{'kind':'Name','value':'Message'}},'selectionSet':{'kind':'SelectionSet','selections':[ {'kind':'Field','name':{'kind':'Name','value':'id'}},{'kind':'Field','name':{'kind':'Name','value':'attachments'}},{'kind':'Field','name':{'kind':'Name','value':'broadcastId'}},{'kind':'Field','name':{'kind':'Name','value':'conversationId'}},{'kind':'Field','name':{'kind':'Name','value':'integrationId'}},{'kind':'Field','name':{'kind':'Name','value':'data'}},{'kind':'Field','name':{'kind':'Name','value':'renderedContent'}},{'kind':'Field','name':{'kind':'Name','value':'report'}},{'kind':'Field','name':{'kind':'Name','value':'failedSendAttempts'}},{'kind':'Field','name':{'kind':'Name','value':'failedDeliveryAttempts'}},{'kind':'Field','name':{'kind':'Name','value':'lastDeliveryFailureAt'}},{'kind':'Field','name':{'kind':'Name','value':'lastSendFailureAt'}},{'kind':'Field','name':{'kind':'Name','value':'failureReason'}},{'kind':'Field','name':{'kind':'Name','value':'unsubscribedAt'}},{'kind':'Field','name':{'kind':'Name','value':'firstClickedAt'}},{'kind':'Field','name':{'kind':'Name','value':'complainedAt'}},{'kind':'Field','name':{'kind':'Name','value':'failedAt'}},{'kind':'Field','name':{'kind':'Name','value':'sentAt'}},{'kind':'Field','name':{'kind':'Name','value':'deliveredAt'}},{'kind':'Field','name':{'kind':'Name','value':'firstOpenedAt'}},{'kind':'Field','name':{'kind':'Name','value':'externalUid'}},{'kind':'Field','name':{'kind':'Name','value':'queuedAt'}},{'kind':'Field','name':{'kind':'Name','value':'createdAt'}},{'kind':'Field','name':{'kind':'Name','value':'updatedAt'}} ]}} ]} as unknown as DocumentNode<InvokeAiAgentQuery, InvokeAiAgentQueryVariables>
export const LoadAiAgentDocument = {'kind':'Document','definitions':[ {'kind':'OperationDefinition','operation':'query','name':{'kind':'Name','value':'LoadAiAgent'},'variableDefinitions':[ {'kind':'VariableDefinition','variable':{'kind':'Variable','name':{'kind':'Name','value':'input'}},'type':{'kind':'NonNullType','type':{'kind':'NamedType','name':{'kind':'Name','value':'LoadAiAgentInput'}}}} ],'selectionSet':{'kind':'SelectionSet','selections':[ {'kind':'Field','name':{'kind':'Name','value':'loadAiAgent'},'arguments':[ {'kind':'Argument','name':{'kind':'Name','value':'input'},'value':{'kind':'Variable','name':{'kind':'Name','value':'input'}}} ],'selectionSet':{'kind':'SelectionSet','selections':[ {'kind':'Field','name':{'kind':'Name','value':'id'}},{'kind':'Field','name':{'kind':'Name','value':'name'}},{'kind':'Field','name':{'kind':'Name','value':'identifier'}},{'kind':'Field','name':{'kind':'Name','value':'avatar'}},{'kind':'Field','name':{'kind':'Name','value':'versionId'}},{'kind':'Field','name':{'kind':'Name','value':'starterMessages'}},{'kind':'Field','name':{'kind':'Name','value':'starterSuggestions'}},{'kind':'Field','name':{'kind':'Name','value':'status'}},{'kind':'Field','name':{'kind':'Name','value':'interactionMode'}} ]}} ]}} ]} as unknown as DocumentNode<LoadAiAgentQuery, LoadAiAgentQueryVariables>
export const LoadInAppChatAgentDocument = {'kind':'Document','definitions':[ {'kind':'OperationDefinition','operation':'query','name':{'kind':'Name','value':'LoadInAppChatAgent'},'variableDefinitions':[ {'kind':'VariableDefinition','variable':{'kind':'Variable','name':{'kind':'Name','value':'identityId'}},'type':{'kind':'NonNullType','type':{'kind':'NamedType','name':{'kind':'Name','value':'UUID'}}}} ],'selectionSet':{'kind':'SelectionSet','selections':[ {'kind':'Field','name':{'kind':'Name','value':'loadInAppChatAgent'},'arguments':[ {'kind':'Argument','name':{'kind':'Name','value':'input'},'value':{'kind':'ObjectValue','fields':[ {'kind':'ObjectField','name':{'kind':'Name','value':'identityId'},'value':{'kind':'Variable','name':{'kind':'Name','value':'identityId'}}} ]}} ],'selectionSet':{'kind':'SelectionSet','selections':[ {'kind':'Field','name':{'kind':'Name','value':'id'}},{'kind':'Field','name':{'kind':'Name','value':'name'}},{'kind':'Field','name':{'kind':'Name','value':'avatar'}},{'kind':'Field','name':{'kind':'Name','value':'starterMessages'}},{'kind':'Field','name':{'kind':'Name','value':'starterSuggestions'}},{'kind':'Field','name':{'kind':'Name','value':'showStarterSuggestionLabel'}} ]}} ]}} ]} as unknown as DocumentNode<LoadInAppChatAgentQuery, LoadInAppChatAgentQueryVariables>
export const MarkInAppChatConversationReadDocument = {'kind':'Document','definitions':[ {'kind':'OperationDefinition','operation':'mutation','name':{'kind':'Name','value':'MarkInAppChatConversationRead'},'variableDefinitions':[ {'kind':'VariableDefinition','variable':{'kind':'Variable','name':{'kind':'Name','value':'identityId'}},'type':{'kind':'NonNullType','type':{'kind':'NamedType','name':{'kind':'Name','value':'UUID'}}}},{'kind':'VariableDefinition','variable':{'kind':'Variable','name':{'kind':'Name','value':'conversationId'}},'type':{'kind':'NonNullType','type':{'kind':'NamedType','name':{'kind':'Name','value':'UUID'}}}},{'kind':'VariableDefinition','variable':{'kind':'Variable','name':{'kind':'Name','value':'lastMessageId'}},'type':{'kind':'NonNullType','type':{'kind':'NamedType','name':{'kind':'Name','value':'UUID'}}}} ],'selectionSet':{'kind':'SelectionSet','selections':[ {'kind':'Field','name':{'kind':'Name','value':'markInAppChatConversationRead'},'arguments':[ {'kind':'Argument','name':{'kind':'Name','value':'input'},'value':{'kind':'ObjectValue','fields':[ {'kind':'ObjectField','name':{'kind':'Name','value':'identityId'},'value':{'kind':'Variable','name':{'kind':'Name','value':'identityId'}}},{'kind':'ObjectField','name':{'kind':'Name','value':'conversationId'},'value':{'kind':'Variable','name':{'kind':'Name','value':'conversationId'}}},{'kind':'ObjectField','name':{'kind':'Name','value':'lastMessageId'},'value':{'kind':'Variable','name':{'kind':'Name','value':'lastMessageId'}}} ]}} ],'selectionSet':{'kind':'SelectionSet','selections':[ {'kind':'Field','name':{'kind':'Name','value':'success'}} ]}} ]}} ]} as unknown as DocumentNode<MarkInAppChatConversationReadMutation, MarkInAppChatConversationReadMutationVariables>
export const PrepareAssetDocument = {'kind':'Document','definitions':[ {'kind':'OperationDefinition','operation':'mutation','name':{'kind':'Name','value':'prepareAsset'},'variableDefinitions':[ {'kind':'VariableDefinition','variable':{'kind':'Variable','name':{'kind':'Name','value':'input'}},'type':{'kind':'NonNullType','type':{'kind':'NamedType','name':{'kind':'Name','value':'PrepareAssetInput'}}}} ],'selectionSet':{'kind':'SelectionSet','selections':[ {'kind':'Field','name':{'kind':'Name','value':'prepareAsset'},'arguments':[ {'kind':'Argument','name':{'kind':'Name','value':'input'},'value':{'kind':'Variable','name':{'kind':'Name','value':'input'}}} ],'selectionSet':{'kind':'SelectionSet','selections':[ {'kind':'FragmentSpread','name':{'kind':'Name','value':'AssetFragment'}} ]}} ]}},{'kind':'FragmentDefinition','name':{'kind':'Name','value':'AssetFragment'},'typeCondition':{'kind':'NamedType','name':{'kind':'Name','value':'Asset'}},'selectionSet':{'kind':'SelectionSet','selections':[ {'kind':'Field','name':{'kind':'Name','value':'attributeId'}},{'kind':'Field','name':{'kind':'Name','value':'createdAt'}},{'kind':'Field','name':{'kind':'Name','value':'data'}},{'kind':'Field','name':{'kind':'Name','value':'id'}},{'kind':'Field','name':{'kind':'Name','value':'mimeType'}},{'kind':'Field','name':{'kind':'Name','value':'name'}},{'kind':'Field','name':{'kind':'Name','value':'processingStatus'}},{'kind':'Field','name':{'kind':'Name','value':'resourceId'}},{'kind':'Field','name':{'kind':'Name','value':'size'}},{'kind':'Field','name':{'kind':'Name','value':'storageProviderId'}},{'kind':'Field','name':{'kind':'Name','value':'updatedAt'}},{'kind':'Field','name':{'kind':'Name','value':'uploadStatus'}},{'kind':'Field','name':{'kind':'Name','value':'uploaderId'}},{'kind':'Field','name':{'kind':'Name','value':'url'}},{'kind':'Field','name':{'kind':'Name','value':'workspaceId'}} ]}} ]} as unknown as DocumentNode<PrepareAssetMutation, PrepareAssetMutationVariables>
export const RemoveCouponFromCartDocument = {'kind':'Document','definitions':[ {'kind':'OperationDefinition','operation':'mutation','name':{'kind':'Name','value':'RemoveCouponFromCart'},'variableDefinitions':[ {'kind':'VariableDefinition','variable':{'kind':'Variable','name':{'kind':'Name','value':'input'}},'type':{'kind':'NonNullType','type':{'kind':'NamedType','name':{'kind':'Name','value':'RemoveCouponFromCartInput'}}}} ],'selectionSet':{'kind':'SelectionSet','selections':[ {'kind':'Field','name':{'kind':'Name','value':'removeCouponFromCart'},'arguments':[ {'kind':'Argument','name':{'kind':'Name','value':'input'},'value':{'kind':'Variable','name':{'kind':'Name','value':'input'}}} ],'selectionSet':{'kind':'SelectionSet','selections':[ {'kind':'FragmentSpread','name':{'kind':'Name','value':'CartFragment'}} ]}} ]}},{'kind':'FragmentDefinition','name':{'kind':'Name','value':'ItemFragment'},'typeCondition':{'kind':'NamedType','name':{'kind':'Name','value':'Item'}},'selectionSet':{'kind':'SelectionSet','selections':[ {'kind':'Field','name':{'kind':'Name','value':'id'}},{'kind':'Field','name':{'kind':'Name','value':'name'}},{'kind':'Field','name':{'kind':'Name','value':'identifier'}},{'kind':'Field','name':{'kind':'Name','value':'description'}},{'kind':'Field','name':{'kind':'Name','value':'createdAt'}},{'kind':'Field','name':{'kind':'Name','value':'updatedAt'}},{'kind':'Field','name':{'kind':'Name','value':'pricings'},'selectionSet':{'kind':'SelectionSet','selections':[ {'kind':'Field','name':{'kind':'Name','value':'id'}},{'kind':'Field','name':{'kind':'Name','value':'kind'}},{'kind':'Field','name':{'kind':'Name','value':'amount'}},{'kind':'Field','name':{'kind':'Name','value':'originalAmount'}},{'kind':'Field','name':{'kind':'Name','value':'isRecurring'}},{'kind':'Field','name':{'kind':'Name','value':'recurringInterval'}},{'kind':'Field','name':{'kind':'Name','value':'recurringIntervalUnit'}},{'kind':'Field','name':{'kind':'Name','value':'appleProductIdentifier'}},{'kind':'Field','name':{'kind':'Name','value':'googleProductIdentifier'}},{'kind':'Field','name':{'kind':'Name','value':'currencyCode'}},{'kind':'Field','name':{'kind':'Name','value':'createdAt'}},{'kind':'Field','name':{'kind':'Name','value':'updatedAt'}} ]}} ]}},{'kind':'FragmentDefinition','name':{'kind':'Name','value':'CartFragment'},'typeCondition':{'kind':'NamedType','name':{'kind':'Name','value':'Order'}},'selectionSet':{'kind':'SelectionSet','selections':[ {'kind':'Field','name':{'kind':'Name','value':'id'}},{'kind':'Field','name':{'kind':'Name','value':'status'}},{'kind':'Field','name':{'kind':'Name','value':'subtotal'}},{'kind':'Field','name':{'kind':'Name','value':'discount'}},{'kind':'Field','name':{'kind':'Name','value':'tax'}},{'kind':'Field','name':{'kind':'Name','value':'total'}},{'kind':'Field','name':{'kind':'Name','value':'gatewayMeta'}},{'kind':'Field','name':{'kind':'Name','value':'currencyCode'}},{'kind':'Field','name':{'kind':'Name','value':'orderItems'},'selectionSet':{'kind':'SelectionSet','selections':[ {'kind':'Field','name':{'kind':'Name','value':'id'}},{'kind':'Field','name':{'kind':'Name','value':'quantity'}},{'kind':'Field','name':{'kind':'Name','value':'unitPrice'}},{'kind':'Field','name':{'kind':'Name','value':'subtotal'}},{'kind':'Field','name':{'kind':'Name','value':'discount'}},{'kind':'Field','name':{'kind':'Name','value':'tax'}},{'kind':'Field','name':{'kind':'Name','value':'total'}},{'kind':'Field','name':{'kind':'Name','value':'custom'}},{'kind':'Field','name':{'kind':'Name','value':'currencyCode'}},{'kind':'Field','name':{'kind':'Name','value':'item'},'selectionSet':{'kind':'SelectionSet','selections':[ {'kind':'FragmentSpread','name':{'kind':'Name','value':'ItemFragment'}} ]}} ]}},{'kind':'Field','name':{'kind':'Name','value':'couponRedemptions'},'selectionSet':{'kind':'SelectionSet','selections':[ {'kind':'Field','name':{'kind':'Name','value':'coupon'},'selectionSet':{'kind':'SelectionSet','selections':[ {'kind':'Field','name':{'kind':'Name','value':'name'}},{'kind':'Field','name':{'kind':'Name','value':'identifier'}},{'kind':'Field','name':{'kind':'Name','value':'discountType'}},{'kind':'Field','name':{'kind':'Name','value':'discountAmount'}},{'kind':'Field','name':{'kind':'Name','value':'currencyCode'}},{'kind':'Field','name':{'kind':'Name','value':'expiresAt'}} ]}} ]}} ]}} ]} as unknown as DocumentNode<RemoveCouponFromCartMutation, RemoveCouponFromCartMutationVariables>
export const ResolveInAppChatConversationDocument = {'kind':'Document','definitions':[ {'kind':'OperationDefinition','operation':'mutation','name':{'kind':'Name','value':'ResolveInAppChatConversation'},'variableDefinitions':[ {'kind':'VariableDefinition','variable':{'kind':'Variable','name':{'kind':'Name','value':'identityId'}},'type':{'kind':'NonNullType','type':{'kind':'NamedType','name':{'kind':'Name','value':'UUID'}}}},{'kind':'VariableDefinition','variable':{'kind':'Variable','name':{'kind':'Name','value':'conversationId'}},'type':{'kind':'NonNullType','type':{'kind':'NamedType','name':{'kind':'Name','value':'UUID'}}}} ],'selectionSet':{'kind':'SelectionSet','selections':[ {'kind':'Field','name':{'kind':'Name','value':'resolveInAppChatConversation'},'arguments':[ {'kind':'Argument','name':{'kind':'Name','value':'input'},'value':{'kind':'ObjectValue','fields':[ {'kind':'ObjectField','name':{'kind':'Name','value':'identityId'},'value':{'kind':'Variable','name':{'kind':'Name','value':'identityId'}}},{'kind':'ObjectField','name':{'kind':'Name','value':'conversationId'},'value':{'kind':'Variable','name':{'kind':'Name','value':'conversationId'}}} ]}} ],'selectionSet':{'kind':'SelectionSet','selections':[ {'kind':'FragmentSpread','name':{'kind':'Name','value':'ChatConversationSummaryFragment'}} ]}} ]}},{'kind':'FragmentDefinition','name':{'kind':'Name','value':'ChatConversationSummaryFragment'},'typeCondition':{'kind':'NamedType','name':{'kind':'Name','value':'ChatConversationSummary'}},'selectionSet':{'kind':'SelectionSet','selections':[ {'kind':'Field','name':{'kind':'Name','value':'conversationId'}},{'kind':'Field','name':{'kind':'Name','value':'category'}},{'kind':'Field','name':{'kind':'Name','value':'context'},'selectionSet':{'kind':'SelectionSet','selections':[ {'kind':'Field','name':{'kind':'Name','value':'kind'}},{'kind':'Field','name':{'kind':'Name','value':'subtype'}},{'kind':'Field','name':{'kind':'Name','value':'id'}},{'kind':'Field','name':{'kind':'Name','value':'reference'}},{'kind':'Field','name':{'kind':'Name','value':'name'}} ]}},{'kind':'Field','name':{'kind':'Name','value':'topic'},'selectionSet':{'kind':'SelectionSet','selections':[ {'kind':'Field','name':{'kind':'Name','value':'id'}},{'kind':'Field','name':{'kind':'Name','value':'label'}} ]}},{'kind':'Field','name':{'kind':'Name','value':'status'}},{'kind':'Field','name':{'kind':'Name','value':'title'}},{'kind':'Field','name':{'kind':'Name','value':'lastMessagePreview'}},{'kind':'Field','name':{'kind':'Name','value':'lastMessageAt'}},{'kind':'Field','name':{'kind':'Name','value':'lastSenderKind'}},{'kind':'Field','name':{'kind':'Name','value':'activityAt'}},{'kind':'Field','name':{'kind':'Name','value':'assignedGroups'},'selectionSet':{'kind':'SelectionSet','selections':[ {'kind':'Field','name':{'kind':'Name','value':'id'}},{'kind':'Field','name':{'kind':'Name','value':'name'}} ]}},{'kind':'Field','name':{'kind':'Name','value':'unreadCount'}} ]}} ]} as unknown as DocumentNode<ResolveInAppChatConversationMutation, ResolveInAppChatConversationMutationVariables>
export const SaveContactsDocument = {'kind':'Document','definitions':[ {'kind':'OperationDefinition','operation':'mutation','name':{'kind':'Name','value':'SaveContacts'},'variableDefinitions':[ {'kind':'VariableDefinition','variable':{'kind':'Variable','name':{'kind':'Name','value':'input'}},'type':{'kind':'NonNullType','type':{'kind':'NamedType','name':{'kind':'Name','value':'SaveContactsInput'}}}} ],'selectionSet':{'kind':'SelectionSet','selections':[ {'kind':'Field','name':{'kind':'Name','value':'saveContacts'},'arguments':[ {'kind':'Argument','name':{'kind':'Name','value':'input'},'value':{'kind':'Variable','name':{'kind':'Name','value':'input'}}} ],'selectionSet':{'kind':'SelectionSet','selections':[ {'kind':'Field','name':{'kind':'Name','value':'contacts'},'selectionSet':{'kind':'SelectionSet','selections':[ {'kind':'FragmentSpread','name':{'kind':'Name','value':'ContactFragment'}} ]}} ]}} ]}},{'kind':'FragmentDefinition','name':{'kind':'Name','value':'ContactFragment'},'typeCondition':{'kind':'NamedType','name':{'kind':'Name','value':'Contact'}},'selectionSet':{'kind':'SelectionSet','selections':[ {'kind':'Field','name':{'kind':'Name','value':'id'}},{'kind':'Field','name':{'kind':'Name','value':'accountId'}},{'kind':'Field','name':{'kind':'Name','value':'name'}},{'kind':'Field','name':{'kind':'Name','value':'kind'}},{'kind':'Field','name':{'kind':'Name','value':'value'}},{'kind':'Field','name':{'kind':'Name','value':'unverifiedValue'}},{'kind':'Field','name':{'kind':'Name','value':'verifiedAt'}},{'kind':'Field','name':{'kind':'Name','value':'status'}},{'kind':'Field','name':{'kind':'Name','value':'tag'}},{'kind':'Field','name':{'kind':'Name','value':'createdAt'}},{'kind':'Field','name':{'kind':'Name','value':'updatedAt'}} ]}} ]} as unknown as DocumentNode<SaveContactsMutation, SaveContactsMutationVariables>
export const SaveStoredPreferencesDocument = {'kind':'Document','definitions':[ {'kind':'OperationDefinition','operation':'mutation','name':{'kind':'Name','value':'SaveStoredPreferences'},'variableDefinitions':[ {'kind':'VariableDefinition','variable':{'kind':'Variable','name':{'kind':'Name','value':'input'}},'type':{'kind':'NonNullType','type':{'kind':'NamedType','name':{'kind':'Name','value':'SaveStoredPreferencesInput'}}}} ],'selectionSet':{'kind':'SelectionSet','selections':[ {'kind':'Field','name':{'kind':'Name','value':'saveStoredPreferences'},'arguments':[ {'kind':'Argument','name':{'kind':'Name','value':'input'},'value':{'kind':'Variable','name':{'kind':'Name','value':'input'}}} ],'selectionSet':{'kind':'SelectionSet','selections':[ {'kind':'Field','name':{'kind':'Name','value':'success'}} ]}} ]}} ]} as unknown as DocumentNode<SaveStoredPreferencesMutation, SaveStoredPreferencesMutationVariables>
export const SearchRecordsDocument = {'kind':'Document','definitions':[ {'kind':'OperationDefinition','operation':'query','name':{'kind':'Name','value':'SearchRecords'},'variableDefinitions':[ {'kind':'VariableDefinition','variable':{'kind':'Variable','name':{'kind':'Name','value':'input'}},'type':{'kind':'NonNullType','type':{'kind':'NamedType','name':{'kind':'Name','value':'SearchRecordsInput'}}}} ],'selectionSet':{'kind':'SelectionSet','selections':[ {'kind':'Field','name':{'kind':'Name','value':'searchRecords'},'arguments':[ {'kind':'Argument','name':{'kind':'Name','value':'input'},'value':{'kind':'Variable','name':{'kind':'Name','value':'input'}}} ]} ]}} ]} as unknown as DocumentNode<SearchRecordsQuery, SearchRecordsQueryVariables>
export const SendInAppChatMessageDocument = {'kind':'Document','definitions':[ {'kind':'OperationDefinition','operation':'mutation','name':{'kind':'Name','value':'SendInAppChatMessage'},'variableDefinitions':[ {'kind':'VariableDefinition','variable':{'kind':'Variable','name':{'kind':'Name','value':'conversationId'}},'type':{'kind':'NonNullType','type':{'kind':'NamedType','name':{'kind':'Name','value':'UUID'}}}},{'kind':'VariableDefinition','variable':{'kind':'Variable','name':{'kind':'Name','value':'identityId'}},'type':{'kind':'NonNullType','type':{'kind':'NamedType','name':{'kind':'Name','value':'UUID'}}}},{'kind':'VariableDefinition','variable':{'kind':'Variable','name':{'kind':'Name','value':'content'}},'type':{'kind':'NonNullType','type':{'kind':'NamedType','name':{'kind':'Name','value':'JSON'}}}},{'kind':'VariableDefinition','variable':{'kind':'Variable','name':{'kind':'Name','value':'clientMessageId'}},'type':{'kind':'NonNullType','type':{'kind':'NamedType','name':{'kind':'Name','value':'String'}}}} ],'selectionSet':{'kind':'SelectionSet','selections':[ {'kind':'Field','name':{'kind':'Name','value':'sendInAppChatMessage'},'arguments':[ {'kind':'Argument','name':{'kind':'Name','value':'input'},'value':{'kind':'ObjectValue','fields':[ {'kind':'ObjectField','name':{'kind':'Name','value':'conversationId'},'value':{'kind':'Variable','name':{'kind':'Name','value':'conversationId'}}},{'kind':'ObjectField','name':{'kind':'Name','value':'identityId'},'value':{'kind':'Variable','name':{'kind':'Name','value':'identityId'}}},{'kind':'ObjectField','name':{'kind':'Name','value':'content'},'value':{'kind':'Variable','name':{'kind':'Name','value':'content'}}},{'kind':'ObjectField','name':{'kind':'Name','value':'clientMessageId'},'value':{'kind':'Variable','name':{'kind':'Name','value':'clientMessageId'}}} ]}} ],'selectionSet':{'kind':'SelectionSet','selections':[ {'kind':'Field','name':{'kind':'Name','value':'id'}},{'kind':'Field','name':{'kind':'Name','value':'conversationId'}},{'kind':'Field','name':{'kind':'Name','value':'renderedContent'}},{'kind':'Field','name':{'kind':'Name','value':'externalUid'}},{'kind':'Field','name':{'kind':'Name','value':'senderId'}},{'kind':'Field','name':{'kind':'Name','value':'aiRole'}},{'kind':'Field','name':{'kind':'Name','value':'sentAt'}},{'kind':'Field','name':{'kind':'Name','value':'createdAt'}} ]}} ]}} ]} as unknown as DocumentNode<SendInAppChatMessageMutation, SendInAppChatMessageMutationVariables>
export const SubscribeContactDocument = {'kind':'Document','definitions':[ {'kind':'OperationDefinition','operation':'mutation','name':{'kind':'Name','value':'SubscribeContact'},'variableDefinitions':[ {'kind':'VariableDefinition','variable':{'kind':'Variable','name':{'kind':'Name','value':'input'}},'type':{'kind':'NonNullType','type':{'kind':'NamedType','name':{'kind':'Name','value':'SubscribeContactInput'}}}} ],'selectionSet':{'kind':'SelectionSet','selections':[ {'kind':'Field','name':{'kind':'Name','value':'subscribeContact'},'arguments':[ {'kind':'Argument','name':{'kind':'Name','value':'input'},'value':{'kind':'Variable','name':{'kind':'Name','value':'input'}}} ],'selectionSet':{'kind':'SelectionSet','selections':[ {'kind':'Field','name':{'kind':'Name','value':'id'}},{'kind':'Field','name':{'kind':'Name','value':'value'}} ]}} ]}} ]} as unknown as DocumentNode<SubscribeContactMutation, SubscribeContactMutationVariables>
export const SummarizeInAppChatConversationsDocument = {'kind':'Document','definitions':[ {'kind':'OperationDefinition','operation':'query','name':{'kind':'Name','value':'SummarizeInAppChatConversations'},'variableDefinitions':[ {'kind':'VariableDefinition','variable':{'kind':'Variable','name':{'kind':'Name','value':'identityId'}},'type':{'kind':'NonNullType','type':{'kind':'NamedType','name':{'kind':'Name','value':'UUID'}}}},{'kind':'VariableDefinition','variable':{'kind':'Variable','name':{'kind':'Name','value':'statuses'}},'type':{'kind':'ListType','type':{'kind':'NonNullType','type':{'kind':'NamedType','name':{'kind':'Name','value':'String'}}}}},{'kind':'VariableDefinition','variable':{'kind':'Variable','name':{'kind':'Name','value':'properties'}},'type':{'kind':'NamedType','name':{'kind':'Name','value':'JSON'}}} ],'selectionSet':{'kind':'SelectionSet','selections':[ {'kind':'Field','name':{'kind':'Name','value':'summarizeInAppChatConversations'},'arguments':[ {'kind':'Argument','name':{'kind':'Name','value':'input'},'value':{'kind':'ObjectValue','fields':[ {'kind':'ObjectField','name':{'kind':'Name','value':'identityId'},'value':{'kind':'Variable','name':{'kind':'Name','value':'identityId'}}},{'kind':'ObjectField','name':{'kind':'Name','value':'statuses'},'value':{'kind':'Variable','name':{'kind':'Name','value':'statuses'}}},{'kind':'ObjectField','name':{'kind':'Name','value':'properties'},'value':{'kind':'Variable','name':{'kind':'Name','value':'properties'}}} ]}} ],'selectionSet':{'kind':'SelectionSet','selections':[ {'kind':'Field','name':{'kind':'Name','value':'count'}} ]}} ]}} ]} as unknown as DocumentNode<SummarizeInAppChatConversationsQuery, SummarizeInAppChatConversationsQueryVariables>
export const SummarizeInAppChatMessagesDocument = {'kind':'Document','definitions':[ {'kind':'OperationDefinition','operation':'query','name':{'kind':'Name','value':'SummarizeInAppChatMessages'},'variableDefinitions':[ {'kind':'VariableDefinition','variable':{'kind':'Variable','name':{'kind':'Name','value':'conversationId'}},'type':{'kind':'NonNullType','type':{'kind':'NamedType','name':{'kind':'Name','value':'UUID'}}}} ],'selectionSet':{'kind':'SelectionSet','selections':[ {'kind':'Field','name':{'kind':'Name','value':'summarizeInAppChatMessages'},'arguments':[ {'kind':'Argument','name':{'kind':'Name','value':'input'},'value':{'kind':'ObjectValue','fields':[ {'kind':'ObjectField','name':{'kind':'Name','value':'conversationId'},'value':{'kind':'Variable','name':{'kind':'Name','value':'conversationId'}}} ]}} ],'selectionSet':{'kind':'SelectionSet','selections':[ {'kind':'Field','name':{'kind':'Name','value':'count'}} ]}} ]}} ]} as unknown as DocumentNode<SummarizeInAppChatMessagesQuery, SummarizeInAppChatMessagesQueryVariables>
export const SummarizeInAppChatUnreadDocument = {'kind':'Document','definitions':[ {'kind':'OperationDefinition','operation':'query','name':{'kind':'Name','value':'SummarizeInAppChatUnread'},'variableDefinitions':[ {'kind':'VariableDefinition','variable':{'kind':'Variable','name':{'kind':'Name','value':'identityId'}},'type':{'kind':'NonNullType','type':{'kind':'NamedType','name':{'kind':'Name','value':'UUID'}}}} ],'selectionSet':{'kind':'SelectionSet','selections':[ {'kind':'Field','name':{'kind':'Name','value':'summarizeInAppChatUnread'},'arguments':[ {'kind':'Argument','name':{'kind':'Name','value':'input'},'value':{'kind':'ObjectValue','fields':[ {'kind':'ObjectField','name':{'kind':'Name','value':'identityId'},'value':{'kind':'Variable','name':{'kind':'Name','value':'identityId'}}} ]}} ],'selectionSet':{'kind':'SelectionSet','selections':[ {'kind':'Field','name':{'kind':'Name','value':'count'}} ]}} ]}} ]} as unknown as DocumentNode<SummarizeInAppChatUnreadQuery, SummarizeInAppChatUnreadQueryVariables>
export const TrackEventDocument = {'kind':'Document','definitions':[ {'kind':'OperationDefinition','operation':'mutation','name':{'kind':'Name','value':'TrackEvent'},'variableDefinitions':[ {'kind':'VariableDefinition','variable':{'kind':'Variable','name':{'kind':'Name','value':'input'}},'type':{'kind':'NonNullType','type':{'kind':'NamedType','name':{'kind':'Name','value':'TrackEventInput'}}}} ],'selectionSet':{'kind':'SelectionSet','selections':[ {'kind':'Field','name':{'kind':'Name','value':'trackEvent'},'arguments':[ {'kind':'Argument','name':{'kind':'Name','value':'input'},'value':{'kind':'Variable','name':{'kind':'Name','value':'input'}}} ],'selectionSet':{'kind':'SelectionSet','selections':[ {'kind':'Field','name':{'kind':'Name','value':'success'}} ]}} ]}} ]} as unknown as DocumentNode<TrackEventMutation, TrackEventMutationVariables>
export const TrackEventsDocument = {'kind':'Document','definitions':[ {'kind':'OperationDefinition','operation':'mutation','name':{'kind':'Name','value':'TrackEvents'},'variableDefinitions':[ {'kind':'VariableDefinition','variable':{'kind':'Variable','name':{'kind':'Name','value':'input'}},'type':{'kind':'NonNullType','type':{'kind':'NamedType','name':{'kind':'Name','value':'TrackEventsInput'}}}} ],'selectionSet':{'kind':'SelectionSet','selections':[ {'kind':'Field','name':{'kind':'Name','value':'trackEvents'},'arguments':[ {'kind':'Argument','name':{'kind':'Name','value':'input'},'value':{'kind':'Variable','name':{'kind':'Name','value':'input'}}} ],'selectionSet':{'kind':'SelectionSet','selections':[ {'kind':'Field','name':{'kind':'Name','value':'success'}} ]}} ]}} ]} as unknown as DocumentNode<TrackEventsMutation, TrackEventsMutationVariables>
export const TrackMessageDocument = {'kind':'Document','definitions':[ {'kind':'OperationDefinition','operation':'mutation','name':{'kind':'Name','value':'TrackMessage'},'variableDefinitions':[ {'kind':'VariableDefinition','variable':{'kind':'Variable','name':{'kind':'Name','value':'input'}},'type':{'kind':'NonNullType','type':{'kind':'NamedType','name':{'kind':'Name','value':'TrackMessageInput'}}}} ],'selectionSet':{'kind':'SelectionSet','selections':[ {'kind':'Field','name':{'kind':'Name','value':'trackMessage'},'arguments':[ {'kind':'Argument','name':{'kind':'Name','value':'input'},'value':{'kind':'Variable','name':{'kind':'Name','value':'input'}}} ],'selectionSet':{'kind':'SelectionSet','selections':[ {'kind':'Field','name':{'kind':'Name','value':'success'}} ]}} ]}} ]} as unknown as DocumentNode<TrackMessageMutation, TrackMessageMutationVariables>
export const TransferCartDocument = {'kind':'Document','definitions':[ {'kind':'OperationDefinition','operation':'mutation','name':{'kind':'Name','value':'TransferCart'},'variableDefinitions':[ {'kind':'VariableDefinition','variable':{'kind':'Variable','name':{'kind':'Name','value':'input'}},'type':{'kind':'NonNullType','type':{'kind':'NamedType','name':{'kind':'Name','value':'TransferCartInput'}}}} ],'selectionSet':{'kind':'SelectionSet','selections':[ {'kind':'Field','name':{'kind':'Name','value':'transferCart'},'arguments':[ {'kind':'Argument','name':{'kind':'Name','value':'input'},'value':{'kind':'Variable','name':{'kind':'Name','value':'input'}}} ],'selectionSet':{'kind':'SelectionSet','selections':[ {'kind':'FragmentSpread','name':{'kind':'Name','value':'CartFragment'}} ]}} ]}},{'kind':'FragmentDefinition','name':{'kind':'Name','value':'ItemFragment'},'typeCondition':{'kind':'NamedType','name':{'kind':'Name','value':'Item'}},'selectionSet':{'kind':'SelectionSet','selections':[ {'kind':'Field','name':{'kind':'Name','value':'id'}},{'kind':'Field','name':{'kind':'Name','value':'name'}},{'kind':'Field','name':{'kind':'Name','value':'identifier'}},{'kind':'Field','name':{'kind':'Name','value':'description'}},{'kind':'Field','name':{'kind':'Name','value':'createdAt'}},{'kind':'Field','name':{'kind':'Name','value':'updatedAt'}},{'kind':'Field','name':{'kind':'Name','value':'pricings'},'selectionSet':{'kind':'SelectionSet','selections':[ {'kind':'Field','name':{'kind':'Name','value':'id'}},{'kind':'Field','name':{'kind':'Name','value':'kind'}},{'kind':'Field','name':{'kind':'Name','value':'amount'}},{'kind':'Field','name':{'kind':'Name','value':'originalAmount'}},{'kind':'Field','name':{'kind':'Name','value':'isRecurring'}},{'kind':'Field','name':{'kind':'Name','value':'recurringInterval'}},{'kind':'Field','name':{'kind':'Name','value':'recurringIntervalUnit'}},{'kind':'Field','name':{'kind':'Name','value':'appleProductIdentifier'}},{'kind':'Field','name':{'kind':'Name','value':'googleProductIdentifier'}},{'kind':'Field','name':{'kind':'Name','value':'currencyCode'}},{'kind':'Field','name':{'kind':'Name','value':'createdAt'}},{'kind':'Field','name':{'kind':'Name','value':'updatedAt'}} ]}} ]}},{'kind':'FragmentDefinition','name':{'kind':'Name','value':'CartFragment'},'typeCondition':{'kind':'NamedType','name':{'kind':'Name','value':'Order'}},'selectionSet':{'kind':'SelectionSet','selections':[ {'kind':'Field','name':{'kind':'Name','value':'id'}},{'kind':'Field','name':{'kind':'Name','value':'status'}},{'kind':'Field','name':{'kind':'Name','value':'subtotal'}},{'kind':'Field','name':{'kind':'Name','value':'discount'}},{'kind':'Field','name':{'kind':'Name','value':'tax'}},{'kind':'Field','name':{'kind':'Name','value':'total'}},{'kind':'Field','name':{'kind':'Name','value':'gatewayMeta'}},{'kind':'Field','name':{'kind':'Name','value':'currencyCode'}},{'kind':'Field','name':{'kind':'Name','value':'orderItems'},'selectionSet':{'kind':'SelectionSet','selections':[ {'kind':'Field','name':{'kind':'Name','value':'id'}},{'kind':'Field','name':{'kind':'Name','value':'quantity'}},{'kind':'Field','name':{'kind':'Name','value':'unitPrice'}},{'kind':'Field','name':{'kind':'Name','value':'subtotal'}},{'kind':'Field','name':{'kind':'Name','value':'discount'}},{'kind':'Field','name':{'kind':'Name','value':'tax'}},{'kind':'Field','name':{'kind':'Name','value':'total'}},{'kind':'Field','name':{'kind':'Name','value':'custom'}},{'kind':'Field','name':{'kind':'Name','value':'currencyCode'}},{'kind':'Field','name':{'kind':'Name','value':'item'},'selectionSet':{'kind':'SelectionSet','selections':[ {'kind':'FragmentSpread','name':{'kind':'Name','value':'ItemFragment'}} ]}} ]}},{'kind':'Field','name':{'kind':'Name','value':'couponRedemptions'},'selectionSet':{'kind':'SelectionSet','selections':[ {'kind':'Field','name':{'kind':'Name','value':'coupon'},'selectionSet':{'kind':'SelectionSet','selections':[ {'kind':'Field','name':{'kind':'Name','value':'name'}},{'kind':'Field','name':{'kind':'Name','value':'identifier'}},{'kind':'Field','name':{'kind':'Name','value':'discountType'}},{'kind':'Field','name':{'kind':'Name','value':'discountAmount'}},{'kind':'Field','name':{'kind':'Name','value':'currencyCode'}},{'kind':'Field','name':{'kind':'Name','value':'expiresAt'}} ]}} ]}} ]}} ]} as unknown as DocumentNode<TransferCartMutation, TransferCartMutationVariables>
export const UnsubscribeContactDocument = {'kind':'Document','definitions':[ {'kind':'OperationDefinition','operation':'mutation','name':{'kind':'Name','value':'UnsubscribeContact'},'variableDefinitions':[ {'kind':'VariableDefinition','variable':{'kind':'Variable','name':{'kind':'Name','value':'input'}},'type':{'kind':'NonNullType','type':{'kind':'NamedType','name':{'kind':'Name','value':'UnsubscribeContactInput'}}}} ],'selectionSet':{'kind':'SelectionSet','selections':[ {'kind':'Field','name':{'kind':'Name','value':'unsubscribeContact'},'arguments':[ {'kind':'Argument','name':{'kind':'Name','value':'input'},'value':{'kind':'Variable','name':{'kind':'Name','value':'input'}}} ],'selectionSet':{'kind':'SelectionSet','selections':[ {'kind':'Field','name':{'kind':'Name','value':'success'}} ]}} ]}} ]} as unknown as DocumentNode<UnsubscribeContactMutation, UnsubscribeContactMutationVariables>