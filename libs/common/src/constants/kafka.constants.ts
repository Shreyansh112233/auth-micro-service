export const KAFKA_TOPICS = {
  // Auth events
  AUTH_USER_REGISTERED: 'auth.user.registered',
  AUTH_USER_LOGGED_IN: 'auth.user.logged_in',
  AUTH_USER_LOGGED_OUT: 'auth.user.logged_out',
  AUTH_TOKEN_REFRESHED: 'auth.token.refreshed',

  // User events
  USER_CREATED: 'user.created',
  USER_UPDATED: 'user.updated',
  USER_DELETED: 'user.deleted',
  USER_GET_BY_ID: 'user.get_by_id',
  USER_GET_BY_EMAIL: 'user.get_by_email',
  USER_GET_ALL: 'user.get_all',

  // Task events
  TASK_CREATED: 'task.created',
  TASK_UPDATED: 'task.updated',
  TASK_DELETED: 'task.deleted',
  TASK_GET_BY_ID: 'task.get_by_id',
  TASK_GET_ALL: 'task.get_all',
  TASK_GET_BY_USER: 'task.get_by_user',
} as const;

export const KAFKA_CONSUMER_GROUPS = {
  AUTH_SERVICE: 'auth-service-group',
  USER_SERVICE: 'user-service-group',
  TASK_SERVICE: 'task-service-group',
  API_GATEWAY: 'api-gateway-group',
} as const;

export const KAFKA_CLIENTS = {
  AUTH_SERVICE: 'AUTH_SERVICE',
  USER_SERVICE: 'USER_SERVICE',
  TASK_SERVICE: 'TASK_SERVICE',
} as const;
