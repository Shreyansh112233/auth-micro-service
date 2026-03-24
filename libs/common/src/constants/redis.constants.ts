export const REDIS_PREFIXES = {
  REFRESH_TOKEN: 'refresh_token:',
  USER_CACHE: 'user_cache:',
  TASK_CACHE: 'task_cache:',
} as const;

export const REDIS_TTL = {
  REFRESH_TOKEN: 7 * 24 * 60 * 60, // 7 days in seconds
  USER_CACHE: 60 * 5, // 5 minutes
  TASK_CACHE: 60 * 2, // 2 minutes
} as const;
