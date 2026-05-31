'use client'
import { useState, useEffect } from 'react'
import { Store, MapPin, Loader, Search, Phone, Tag } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { toast } from 'react-hot-toast'
import { getWasteCollectionTasks, getUserByEmail, updateTaskStatus } from '@/utils/db/actions'

type CollectionTask = {
  id: number
  location: string
  wasteType: string
  amount: string
  status: 'pending' | 'in_progress' | 'completed' | 'verified'
  date: string
  collectorId: number | null
}

const ITEMS_PER_PAGE = 6

// Function to estimate scrap value based on waste type and amount
const estimateScrapValue = (wasteType: string, amount: string) => {
  const typeStr = wasteType.toLowerCase()
  let basePricePerKg = 0

  if (typeStr.includes('e-waste') || typeStr.includes('electronic')) basePricePerKg = 150
  else if (typeStr.includes('metal') || typeStr.includes('iron') || typeStr.includes('aluminum') || typeStr.includes('copper')) basePricePerKg = 40
  else if (typeStr.includes('paper') || typeStr.includes('cardboard') || typeStr.includes('newspaper')) basePricePerKg = 15
  else if (typeStr.includes('plastic') || typeStr.includes('bottle')) basePricePerKg = 20
  else if (typeStr.includes('glass')) basePricePerKg = 5
  
  // Try to extract a number from the amount string
  const amountMatch = amount.match(/(\d+(\.\d+)?)/)
  const numericAmount = amountMatch ? parseFloat(amountMatch[0]) : 1

  const totalValue = Math.round(basePricePerKg * numericAmount)
  return totalValue > 0 ? totalValue : null
}

export default function MarketplacePage() {
  const [tasks, setTasks] = useState<CollectionTask[]>([])
  const [loading, setLoading] = useState(true)
  const [searchTerm, setSearchTerm] = useState('')
  const [currentPage, setCurrentPage] = useState(1)
  const [user, setUser] = useState<{ id: number; email: string; name: string } | null>(null)

  useEffect(() => {
    const fetchUserAndTasks = async () => {
      setLoading(true)
      try {
        const userEmail = localStorage.getItem('userEmail')
        if (userEmail) {
          const fetchedUser = await getUserByEmail(userEmail)
          if (fetchedUser) setUser(fetchedUser)
        }

        const fetchedTasks = await getWasteCollectionTasks()
        
        // Filter tasks that have actual scrap value and are still pending
        const marketplaceItems = fetchedTasks.filter(task => {
            const val = estimateScrapValue(task.wasteType, task.amount)
            return val !== null && task.status === 'pending'
        })
        
        setTasks(marketplaceItems as CollectionTask[])
      } catch (error) {
        console.error('Error fetching marketplace data:', error)
        toast.error('Failed to load marketplace listings.')
      } finally {
        setLoading(false)
      }
    }

    fetchUserAndTasks()
  }, [])

  const filteredTasks = tasks.filter(task =>
    task.location.toLowerCase().includes(searchTerm.toLowerCase()) || 
    task.wasteType.toLowerCase().includes(searchTerm.toLowerCase())
  )

  const pageCount = Math.ceil(filteredTasks.length / ITEMS_PER_PAGE) || 1
  const paginatedTasks = filteredTasks.slice(
    (currentPage - 1) * ITEMS_PER_PAGE,
    currentPage * ITEMS_PER_PAGE
  )

  const handleClaim = async (taskId: number) => {
    if (!user) {
      toast.error('Please log in to claim items.')
      return
    }
    try {
      // Actually update the DB so the claim is real and permanent
      await updateTaskStatus(taskId, 'in_progress', user.id);
      toast.success('Item claimed! A notification has been sent to the owner.')
      setTasks(tasks.filter(t => t.id !== taskId))
    } catch (error) {
      toast.error('Failed to claim item. Please try again.')
    }
  }

  return (
    <div className="p-4 sm:p-6 lg:p-8 max-w-6xl mx-auto">
      <div className="flex items-center mb-6 text-green-700">
        <Store className="h-8 w-8 mr-3" />
        <h1 className="text-3xl font-bold">Scrap Marketplace</h1>
      </div>
      <p className="text-gray-600 mb-8 max-w-2xl text-lg">
        Connect directly with households and businesses. Claim valuable recyclables like e-waste, metal, and cardboard for your recycling business or scrap yard.
      </p>
      
      <div className="mb-6 flex items-center bg-white p-2 rounded-xl shadow-sm border border-gray-100">
        <Input
          type="text"
          placeholder="Search by area or material (e.g., 'E-waste', 'Delhi')..."
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          className="border-none focus-visible:ring-0 text-base"
        />
        <Button className="bg-green-600 hover:bg-green-700 text-white rounded-lg">
          <Search className="h-5 w-5 mr-2" /> Search
        </Button>
      </div>

      {loading ? (
        <div className="flex justify-center items-center h-64">
          <Loader className="animate-spin h-8 w-8 text-green-600" />
        </div>
      ) : (
        <>
          {paginatedTasks.length === 0 ? (
            <div className="text-center py-16 bg-white rounded-xl border border-dashed border-gray-300">
              <Store className="h-12 w-12 text-gray-300 mx-auto mb-4" />
              <h3 className="text-lg font-medium text-gray-900">No scrap listings found</h3>
              <p className="text-gray-500 mt-1">Try adjusting your search terms.</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
              {paginatedTasks.map(task => {
                const estimatedValue = estimateScrapValue(task.wasteType, task.amount)
                return (
                  <div key={task.id} className="bg-white rounded-xl shadow-sm hover:shadow-md transition-shadow border border-gray-100 overflow-hidden flex flex-col">
                    <div className="bg-gradient-to-r from-green-50 to-emerald-50 p-4 border-b border-gray-100">
                      <div className="flex justify-between items-start">
                        <h3 className="font-semibold text-lg text-gray-800 capitalize truncate" title={task.wasteType}>
                          {task.wasteType}
                        </h3>
                        <span className="bg-green-100 text-green-800 text-xs font-bold px-2 py-1 rounded-full flex items-center">
                          <Tag className="h-3 w-3 mr-1" /> ₹{estimatedValue} Est.
                        </span>
                      </div>
                      <p className="text-gray-600 font-medium mt-1">{task.amount}</p>
                    </div>
                    
                    <div className="p-4 flex-1 flex flex-col justify-between">
                      <div className="space-y-3 mb-4">
                        <div className="flex items-start text-sm text-gray-600">
                          <MapPin className="h-4 w-4 mr-2 text-gray-400 shrink-0 mt-0.5" />
                          <span className="line-clamp-2">{task.location}</span>
                        </div>
                        <div className="flex items-center text-sm text-gray-600">
                          <span className="bg-gray-100 px-2 py-1 rounded text-xs">Listed: {task.date}</span>
                        </div>
                      </div>
                      
                      <div className="flex gap-2 mt-auto">
                        <Button 
                          onClick={() => handleClaim(task.id)} 
                          className="flex-1 bg-green-600 hover:bg-green-700 text-white shadow-sm"
                        >
                          Claim Items
                        </Button>
                        <Button variant="outline" className="px-3" title="Contact Owner">
                          <Phone className="h-4 w-4" />
                        </Button>
                      </div>
                    </div>
                  </div>
                )
              })}
            </div>
          )}

          {pageCount > 1 && (
            <div className="mt-8 flex justify-center gap-2">
              <Button
                variant="outline"
                onClick={() => setCurrentPage(prev => Math.max(prev - 1, 1))}
                disabled={currentPage === 1}
              >
                Previous
              </Button>
              <div className="flex items-center px-4 text-sm text-gray-600 font-medium">
                Page {currentPage} of {pageCount}
              </div>
              <Button
                variant="outline"
                onClick={() => setCurrentPage(prev => Math.min(prev + 1, pageCount))}
                disabled={currentPage === pageCount}
              >
                Next
              </Button>
            </div>
          )}
        </>
      )}
    </div>
  )
}
