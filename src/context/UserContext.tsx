"use client"

import { createContext, useContext, useState, useEffect, useCallback, ReactNode } from "react"
import { getUserByEmail, getUserBalance } from "@/utils/db/actions"

type User = {
  id: number
  email: string
  name: string
}

type UserContextType = {
  user: User | null
  balance: number
  isAuthenticated: boolean
  isLoading: boolean
  refreshUser: () => Promise<void>
  refreshBalance: () => Promise<void>
}

const UserContext = createContext<UserContextType>({
  user: null,
  balance: 0,
  isAuthenticated: false,
  isLoading: true,
  refreshUser: async () => {},
  refreshBalance: async () => {},
})

export function UserProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null)
  const [balance, setBalance] = useState(0)
  const [isAuthenticated, setIsAuthenticated] = useState(false)
  const [isLoading, setIsLoading] = useState(true)

  const refreshBalance = useCallback(async (userId?: number) => {
    const id = userId ?? user?.id
    if (!id) return
    try {
      const bal = await getUserBalance(id)
      setBalance(bal)
    } catch (e) {
      console.error("Error fetching balance:", e)
    }
  }, [user?.id])

  const refreshUser = useCallback(async () => {
    const email = localStorage.getItem("userEmail")
    const name = localStorage.getItem("userName")
    if (email) {
      setIsAuthenticated(true)
      try {
        const fetchedUser = await getUserByEmail(email)
        if (fetchedUser) {
          setUser(fetchedUser)
          const bal = await getUserBalance(fetchedUser.id)
          setBalance(bal)
        }
      } catch (e) {
        console.error("Error in UserContext refreshUser:", e)
      }
    } else {
      setUser(null)
      setBalance(0)
      setIsAuthenticated(false)
    }
    setIsLoading(false)
  }, [])

  useEffect(() => {
    refreshUser()

    const handleAuthChange = () => refreshUser()
    const handleBalanceUpdate = (e: Event) => {
      const detail = (e as CustomEvent).detail
      if (typeof detail === "number") setBalance(detail)
    }
    const handleStorage = () => refreshUser()

    window.addEventListener("authChanged", handleAuthChange)
    window.addEventListener("balanceUpdated", handleBalanceUpdate)
    window.addEventListener("storage", handleStorage)
    return () => {
      window.removeEventListener("authChanged", handleAuthChange)
      window.removeEventListener("balanceUpdated", handleBalanceUpdate)
      window.removeEventListener("storage", handleStorage)
    }
  }, [refreshUser])

  return (
    <UserContext.Provider value={{ user, balance, isAuthenticated, isLoading, refreshUser, refreshBalance }}>
      {children}
    </UserContext.Provider>
  )
}

export function useUser() {
  return useContext(UserContext)
}
