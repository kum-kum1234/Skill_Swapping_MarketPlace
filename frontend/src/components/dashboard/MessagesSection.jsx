import { useCallback, useEffect, useState } from 'react'
import SectionCard from '../common/SectionCard'
import { useAuthContext } from '../../context/AuthContext'
import { fetchRequests } from '../../services/requestService'
import {
  fetchContacts,
  fetchConversation,
  sendMessage,
} from '../../services/messageService'

function MessagesSection() {
  const { token, user } = useAuthContext()
  const [contacts, setContacts] = useState([])
  const [swapPartners, setSwapPartners] = useState([])
  const [partnerId, setPartnerId] = useState('')
  const [messages, setMessages] = useState([])
  const [partnerName, setPartnerName] = useState('')
  const [draft, setDraft] = useState('')
  const [loading, setLoading] = useState(true)
  const [sending, setSending] = useState(false)
  const [error, setError] = useState('')

  const loadContacts = useCallback(async () => {
    if (!token) return
    setLoading(true)
    setError('')
    try {
      const [contactsRes, requestsRes] = await Promise.all([
        fetchContacts(token),
        fetchRequests(token),
      ])
      setContacts(contactsRes.data.contacts || [])

      const requests = requestsRes.data.requests || []
      const partnerMap = new Map()
      for (const req of requests) {
        if (!['approved', 'completed'].includes(req.status)) continue
        const other = req.senderId === user?.id ? req.receiver : req.sender
        if (other?.id && !partnerMap.has(other.id)) {
          partnerMap.set(other.id, {
            id: other.id,
            name: other.name,
            skill: req.skill,
            status: req.status,
          })
        }
      }
      setSwapPartners(Array.from(partnerMap.values()))
    } catch (err) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }, [token, user?.id])

  const loadConversation = useCallback(
    async (id) => {
      if (!token || !id) return
      setError('')
      try {
        const response = await fetchConversation(token, id)
        setMessages(response.data.messages || [])
        setPartnerName(response.data.partner?.name || 'User')
      } catch (err) {
        setError(err.message)
      }
    },
    [token],
  )

  useEffect(() => {
    loadContacts()
  }, [loadContacts])

  useEffect(() => {
    if (partnerId) {
      loadConversation(partnerId)
    }
  }, [partnerId, loadConversation])

  const handleSend = async (event) => {
    event.preventDefault()
    if (!partnerId || !draft.trim()) return
    setSending(true)
    setError('')
    try {
      await sendMessage(token, { receiverId: partnerId, message: draft.trim() })
      setDraft('')
      await loadConversation(partnerId)
      await loadContacts()
    } catch (err) {
      setError(err.message)
    } finally {
      setSending(false)
    }
  }

  return (
    <SectionCard title="Messages">
      <p className="helper-text">
        After a request is <strong>approved</strong>, you can chat with your swap partner here.
        Contacts appear on the left; messages show on the right when you select someone.
      </p>
      {error ? <p className="error-text">{error}</p> : null}
      {loading ? <p>Loading contacts...</p> : null}

      <div className="messages-layout">
        <aside className="contacts-panel">
          <h3 className="subsection-title">Swap partners</h3>
          {swapPartners.length === 0 ? (
            <p className="helper-text">
              No approved swaps yet. Approve a request under Requests, then come back to chat.
            </p>
          ) : (
            <ul className="skill-list">
              {swapPartners.map((p) => (
                <li key={p.id}>
                  <button
                    type="button"
                    className={partnerId === p.id ? 'tab-active contact-btn' : 'contact-btn'}
                    onClick={() => setPartnerId(p.id)}
                  >
                    {p.name}
                    <span className="detail-sub">{p.skill} · {p.status}</span>
                  </button>
                </li>
              ))}
            </ul>
          )}

          <h3 className="subsection-title">Recent chats</h3>
          {contacts.length === 0 ? (
            <p className="helper-text">No messages sent yet.</p>
          ) : (
            <ul className="skill-list">
              {contacts.map((c) => (
                <li key={c.id}>
                  <button
                    type="button"
                    className={partnerId === c.id ? 'tab-active contact-btn' : 'contact-btn'}
                    onClick={() => setPartnerId(c.id)}
                  >
                    {c.name}
                    {c.lastMessage ? (
                      <span className="detail-sub">{c.lastMessage}</span>
                    ) : null}
                  </button>
                </li>
              ))}
            </ul>
          )}
        </aside>

        <div className="chat-panel">
          {partnerId ? (
            <>
              <h3 className="subsection-title">Chat with {partnerName}</h3>
              <ul className="chat-messages">
                {messages.map((msg) => (
                  <li
                    key={msg.id}
                    className={msg.senderId === user?.id ? 'chat-out' : 'chat-in'}
                  >
                    {msg.message}
                  </li>
                ))}
              </ul>
              <form className="chat-form" onSubmit={handleSend}>
                <input
                  type="text"
                  value={draft}
                  onChange={(e) => setDraft(e.target.value)}
                  placeholder="Type a message"
                  required
                />
                <button type="submit" disabled={sending}>
                  Send
                </button>
              </form>
            </>
          ) : (
            <p className="helper-text">
              Select a swap partner or recent chat to view messages. Type below to send your first
              message.
            </p>
          )}
        </div>
      </div>
    </SectionCard>
  )
}

export default MessagesSection
