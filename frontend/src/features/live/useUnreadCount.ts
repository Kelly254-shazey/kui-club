import { useQuery } from '@tanstack/react-query'
import { http } from '@/api/http'
import { useAuth } from '@/auth/AuthContext'

export function useUnreadCount() {
  const { isAuthenticated } = useAuth()
  const inbox = useQuery({
    queryKey: ['laravel', 'notifications', 1],
    queryFn: () => http.get<{ unread_count: number }>('/notifications?page=1'),
    enabled: isAuthenticated,
    refetchInterval: 30000,
    refetchOnWindowFocus: true,
  })
  return inbox.data?.unread_count ?? 0
}
