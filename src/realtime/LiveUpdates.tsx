import { createContext, useContext, useEffect, useState, type ReactNode } from 'react'
import { useQueryClient } from '@tanstack/react-query'
import Pusher from 'pusher-js'
import { http } from '@/api/http'
import { useAuth } from '@/auth/AuthContext'

const ForumLiveContext = createContext(false)

export function LiveUpdatesProvider({ children }: { children: ReactNode }) {
  const { isAuthenticated } = useAuth()
  const client = useQueryClient()
  const [forumLive, setForumLive] = useState(false)

  useEffect(() => {
    const key = import.meta.env.VITE_REVERB_APP_KEY as string | undefined
    if (!isAuthenticated || !key) return
    let disposed = false
    const secure = window.location.protocol === 'https:'
    const port = window.location.port ? Number(window.location.port) : secure ? 443 : 80
    const connection = new Pusher(key, {
      cluster: 'mt1', wsHost: window.location.hostname, wsPort: port, wssPort: port,
      forceTLS: secure, enabledTransports: ['ws', 'wss'], enableStats: false,
      channelAuthorization: {
        customHandler: (params, callback) => {
          http.post<{ auth: string }>('/broadcasting/auth', { socket_id: params.socketId, channel_name: params.channelName })
            .then(data => callback(null, data)).catch(error => callback(error instanceof Error ? error : new Error('Channel authorization failed.'), null))
        },
      },
    })
    const channel = connection.subscribe('private-forum')
    const refresh = () => {
      void client.invalidateQueries({ queryKey: ['laravel', 'forum'] })
      void client.invalidateQueries({ queryKey: ['laravel', 'forum-posts'] })
    }
    channel.bind('pusher:subscription_succeeded', () => { if (!disposed) { setForumLive(true); refresh() } })
    channel.bind('pusher:subscription_error', () => { if (!disposed) setForumLive(false) })
    channel.bind('forum.changed', refresh)
    connection.connection.bind('state_change', ({ current }: { current: string }) => {
      if (!disposed && current !== 'connected') setForumLive(false)
    })
    return () => { disposed = true; connection.unsubscribe('private-forum'); connection.disconnect(); setForumLive(false) }
  }, [client, isAuthenticated])

  return <ForumLiveContext.Provider value={forumLive}>{children}</ForumLiveContext.Provider>
}

export function useForumLive() { return useContext(ForumLiveContext) }
