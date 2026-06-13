import { useCallback, useEffect, useState } from 'react'
import SectionCard from '../common/SectionCard'
import { useAuthContext } from '../../context/AuthContext'
import { fetchWishlist, removeFromWishlist } from '../../services/wishlistService'
import BookPaidModal from './BookPaidModal'

function WishlistSection() {
  const { token } = useAuthContext()
  const [items, setItems] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [paidSkill, setPaidSkill] = useState(null)

  const load = useCallback(async () => {
    if (!token) return
    setLoading(true)
    setError('')
    try {
      const res = await fetchWishlist(token)
      setItems(res.data.items || [])
    } catch (err) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }, [token])

  useEffect(() => {
    load()
  }, [load])

  const handleRemove = async (skillId) => {
    try {
      await removeFromWishlist(token, skillId)
      await load()
    } catch (err) {
      setError(err.message)
    }
  }

  return (
    <SectionCard title="Wishlist">
      <p className="helper-text">Saved courses and skills you want to book later.</p>
      {error ? <p className="error-text">{error}</p> : null}
      {loading ? <p>Loading...</p> : null}
      {!loading && items.length === 0 ? (
        <p className="helper-text">No items yet. Save skills from Explore using Save to wishlist.</p>
      ) : null}
      <ul className="explore-list">
        {items.map((item) => {
          const s = item.skill
          if (!s) return null
          return (
            <li key={item.id} className="explore-item">
              <div className="explore-item-main">
                <strong>{s.name}</strong>
                <span>
                  {s.user?.name} · {s.category} · from ₹{s.minPrice ?? s.price ?? '—'}
                </span>
              </div>
              <div className="explore-item-actions">
                {s.isPaidAvailable ? (
                  <button type="button" onClick={() => setPaidSkill(s)}>
                    Book session
                  </button>
                ) : null}
                <button
                  type="button"
                  className="secondary-btn"
                  onClick={() => handleRemove(s.id)}
                >
                  Remove
                </button>
              </div>
            </li>
          )
        })}
      </ul>
      {paidSkill ? (
        <BookPaidModal skill={paidSkill} onClose={() => setPaidSkill(null)} onBooked={load} />
      ) : null}
    </SectionCard>
  )
}

export default WishlistSection
