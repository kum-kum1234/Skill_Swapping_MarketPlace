import { useEffect, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import OverviewSection from '../../components/dashboard/OverviewSection'
import MySkillsSection from '../../components/dashboard/MySkillsSection'
import TutorCoursesSection from '../../components/dashboard/TutorCoursesSection'
import MyCoursesSection from '../../components/dashboard/MyCoursesSection'
import ExploreSection from '../../components/dashboard/ExploreSection'
import RequestsSection from '../../components/dashboard/RequestsSection'
import ReviewsSection from '../../components/dashboard/ReviewsSection'
import ProgressSection from '../../components/dashboard/ProgressSection'
import MessagesSection from '../../components/dashboard/MessagesSection'
import PaidSessionsSection from '../../components/dashboard/PaidSessionsSection'
import WishlistSection from '../../components/dashboard/WishlistSection'
import MyLearningPage from '../../components/dashboard/MyLearningPage'
import CertificatesPage from '../../components/dashboard/CertificatesPage'
import DashboardShell from '../../components/layout/DashboardShell'
import { useAuthContext } from '../../context/AuthContext'
import { useRequestNotifications } from '../../context/RequestNotificationsContext'
import { tabsForUser } from '../../constants/roleConfig'

function DashboardPage() {
  const { user } = useAuthContext()
  const [searchParams, setSearchParams] = useSearchParams()
  const tabParam = searchParams.get('tab') || 'overview'
  const requestIdParam = searchParams.get('requestId')
  const exploreQuery = searchParams.get('q') || ''
  const [activeTab, setActiveTab] = useState(tabParam)
  const [exploreSwapSkill, setExploreSwapSkill] = useState(null)
  const { pendingCount, refreshNotifications } = useRequestNotifications()

  const tabs = tabsForUser(user?.category)
  const displayName = user?.name?.split(' ')[0] || user?.name || 'there'
  const canManageSkills = tabs.some((t) => t.id === 'skills')

  useEffect(() => {
    setActiveTab(tabParam)
  }, [tabParam])

  useEffect(() => {
    if (!tabs.some((t) => t.id === activeTab)) {
      setActiveTab('overview')
    }
  }, [tabs, activeTab])

  const switchTab = (tabId) => {
    setActiveTab(tabId)
    const next = new URLSearchParams(searchParams)
    next.set('tab', tabId)
    if (tabId !== 'requests') {
      next.delete('requestId')
    }
    if (tabId !== 'explore') {
      next.delete('q')
    }
    setSearchParams(next, { replace: true })
  }

  const handleRequestOpened = () => {
    const next = new URLSearchParams(searchParams)
    next.delete('requestId')
    setSearchParams(next, { replace: true })
    refreshNotifications()
  }

  const openExploreWithSkill = (skill) => {
    setExploreSwapSkill(skill)
    switchTab('explore')
  }

  return (
    <DashboardShell
      activeTab={activeTab}
      onTabChange={switchTab}
      tabs={tabs}
      pendingCount={pendingCount}
    >
      <div className="dashboard-page">
        {activeTab === 'overview' ? (
          <>
            <header className="dashboard-welcome">
              <div>
                <h2 className="dashboard-welcome-title">Welcome back, {displayName}! 👋</h2>
                <p className="dashboard-welcome-sub">
                  Here&apos;s what&apos;s happening with your learning journey.
                </p>
              </div>
              {canManageSkills ? (
                <button
                  type="button"
                  className="btn-primary dashboard-add-skill"
                  onClick={() => switchTab('skills')}
                >
                  + Add New Skill
                </button>
              ) : null}
            </header>
            <OverviewSection onNavigateTab={switchTab} />
          </>
        ) : null}

        {activeTab === 'skills' ? (
          user?.category === 1 ? <TutorCoursesSection /> : <MySkillsSection />
        ) : null}
        {activeTab === 'courses' ? <MyCoursesSection /> : null}
        {activeTab === 'explore' ? (
          <ExploreSection
            initialSwapSkill={exploreSwapSkill}
            initialSearchQuery={exploreQuery}
            onSwapSkillConsumed={() => setExploreSwapSkill(null)}
            onRequestSent={refreshNotifications}
          />
        ) : null}
        {activeTab === 'learning' ? <MyLearningPage /> : null}
        {activeTab === 'certificates' ? <CertificatesPage /> : null}
        {activeTab === 'requests' ? (
          <RequestsSection
            initialRequestId={requestIdParam}
            onRequestOpened={handleRequestOpened}
          />
        ) : null}
        {activeTab === 'paid' ? <PaidSessionsSection /> : null}
        {activeTab === 'wishlist' ? <WishlistSection /> : null}
        {activeTab === 'messages' ? <MessagesSection /> : null}
        {activeTab === 'reviews' ? <ReviewsSection /> : null}
        {activeTab === 'progress' ? <ProgressSection /> : null}
      </div>
    </DashboardShell>
  )
}

export default DashboardPage
