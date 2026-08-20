import type { User } from './types';

export function userInitials(name: string) {
  return name
    .split(' ')
    .filter(Boolean)
    .map((part) => part[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();
}

export function UserAvatar({ user, className = 'w-10 h-10' }: { user: User; className?: string }) {
  if (user.avatar_url) {
    return <img src={user.avatar_url} alt={user.name} className={`${className} rounded-full object-cover`} />;
  }
  return (
    <span
      className={`${className} rounded-full bg-indigo-100 dark:bg-indigo-900 flex items-center justify-center font-bold text-indigo-700 dark:text-indigo-300`}
    >
      {userInitials(user.name)}
    </span>
  );
}
