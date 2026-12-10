import { Link } from 'react-router-dom'
import { useAuth } from '../../context/AuthContext'
import { usePlan } from '../../context/PlanContext'

function planLabel(planId: string | null | undefined) {
  if (!planId) return 'Professional'
  if (planId.includes('yearly')) return 'Professional, yearly'
  return 'Professional, monthly'
}

function formatDay(iso: string) {
  return new Date(iso).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })
}

const UsageStats = () => {
  const { user, conversionCount, remainingFreeConversions, FREE_CONVERSION_LIMIT, isPro } = useAuth()
  const { planProfile, planLoading } = usePlan()

  if (planLoading) {
    return (
      <section aria-label="Usage" aria-busy="true">
        <dl className="dash-figures">
          {['Plan', 'Converted', 'Left'].map((label) => (
            <div key={label}>
              <dt>{label}</dt>
              <dd className="dash-muted">…</dd>
            </div>
          ))}
        </dl>
      </section>
    )
  }

  if (isPro) {
    const cancelled = planProfile?.subscriptionStatus === 'cancelled'
    return (
      <section aria-label="Your plan">
        <dl className="dash-figures">
          <div>
            <dt>Plan</dt>
            <dd className="is-text">{planLabel(planProfile?.planId)}</dd>
          </div>
          <div>
            <dt>Converted</dt>
            <dd>{conversionCount}</dd>
          </div>
          <div>
            <dt>Left</dt>
            <dd className="is-text">No limit</dd>
          </div>
          {planProfile?.renewalDate && (
            <div>
              <dt>{cancelled ? 'Pro until' : 'Renews'}</dt>
              <dd className="is-text tabular-nums">{formatDay(planProfile.renewalDate)}</dd>
            </div>
          )}
        </dl>
        <div className="dash-usage-foot">
          <p>Files up to 15 pages and 50 MB, with the more accurate OCR.</p>
          <Link to="/dashboard#profile" className="dash-textlink">Plan and invoices</Link>
        </div>
      </section>
    )
  }

  const limit = FREE_CONVERSION_LIMIT || 5
  const used = Math.min(conversionCount, limit)
  const usedShare = Math.round((used / limit) * 100)

  return (
    <section aria-label="Free conversions">
      <dl className="dash-figures">
        <div>
          <dt>Plan</dt>
          <dd className="is-text">Free</dd>
        </div>
        <div>
          <dt>Converted</dt>
          <dd>{conversionCount}</dd>
        </div>
        <div>
          <dt>Left</dt>
          <dd>
            {remainingFreeConversions}
            <small> of {limit}</small>
          </dd>
        </div>
      </dl>
      <div
        className="dash-meter"
        role="meter"
        aria-label="Free conversions used"
        aria-valuemin={0}
        aria-valuemax={limit}
        aria-valuenow={used}
        aria-valuetext={`${used} of ${limit} used`}
      >
        <span style={{ width: `${usedShare}%` }} />
      </div>
      <div className="dash-usage-foot">
        <p>
          {user
            ? `${used} of ${limit} free conversions used. Pro has no limit and takes files up to 15 pages.`
            : 'Guests get 3 free conversions every 24 hours. Sign in for 5.'}
        </p>
        <Link to="/pricing" className="dash-textlink">See Pro</Link>
      </div>
    </section>
  )
}

export default UsageStats
