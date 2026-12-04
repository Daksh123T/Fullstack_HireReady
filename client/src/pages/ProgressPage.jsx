import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { AlertCircle, Eye, Play, RefreshCw } from 'lucide-react';
import {
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { fetchDriveHistory } from '../services/api';
import { useToast } from '../context/ToastContext';
import { PageLoader } from '../components/Spinner';

const VERDICT_BADGES = {
  'Highly Likely': 'bg-[#173D2B] text-[#FFFFFF] border-[#173D2B]',
  Moderate: 'bg-[#FFFFFF] text-[#173D2B] border-[#557B45]',
  'Needs Improvement': 'bg-[#F8F8F2] text-[#777C75] border-[#B9CBAA]',
};

const formatDateTime = (iso) => {
  if (!iso) return '—';
  return new Date(iso).toLocaleString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
};

export default function ProgressPage() {
  const navigate = useNavigate();
  const { showToast } = useToast();

  const [attempts, setAttempts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState('');
  const [retryTrigger, setRetryTrigger] = useState(0);

  useEffect(() => {
    let active = true;
    const load = async () => {
      try {
        const list = await fetchDriveHistory();
        if (!active) return;
        setAttempts(Array.isArray(list) ? list : []);
      } catch (err) {
        if (!active) return;
        const msg =
          err?.response?.data?.message || 'Failed to load placement drive history.';
        setErrorMsg(msg);
        showToast(msg, 'error');
      } finally {
        if (active) setLoading(false);
      }
    };
    load();
    return () => {
      active = false;
    };
  }, [retryTrigger, showToast]);

  const handleRetry = () => {
    setLoading(true);
    setErrorMsg('');
    setRetryTrigger((c) => c + 1);
  };

  const chronological = useMemo(() => {
    return [...attempts]
      .sort(
        (a, b) =>
          new Date(a.createdAt || 0).getTime() - new Date(b.createdAt || 0).getTime()
      )
      .map((item, idx) => ({
        attemptLabel: `Attempt ${idx + 1}`,
        probability: item.probability ?? 0,
        aptitude: item.roundScores?.aptitude ?? item.aptitude?.score ?? 0,
        technical: item.roundScores?.technical ?? item.technical?.score ?? 0,
        hr:
          item.roundScores?.hr ??
          Math.round(((item.hr?.score ?? 0) / 10) * 100),
      }));
  }, [attempts]);

  const stats = useMemo(() => {
    if (chronological.length === 0) {
      return { total: 0, best: 0, average: 0, improvement: 0 };
    }

    const probs = chronological.map((c) => c.probability);
    const total = probs.length;
    const best = Math.max(...probs);
    const average = Math.round(probs.reduce((sum, p) => sum + p, 0) / total);
    const improvement = total >= 2 ? probs[total - 1] - probs[0] : 0;

    return { total, best, average, improvement };
  }, [chronological]);

  const handleViewResult = (attempt) => {
    navigate('/result', { state: { historicalAttempt: attempt } });
  };

  if (loading) {
    return <PageLoader message="Loading your analytics..." />;
  }

  return (
    <div className="animate-page-enter space-y-10">
      {/* Header */}
      <header className="flex flex-col gap-5 border-b border-[#173D2B] pb-8 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <span className="text-[11px] font-medium uppercase tracking-[0.2em] text-[#557B45]">
            Performance Analytics
          </span>
          <h1 className="mt-2 font-editorial text-[42px] sm:text-[58px] font-light leading-[1.02] tracking-[-0.015em] text-[#173D2B]">
            My Progress.
          </h1>
          <p className="mt-2 text-sm sm:text-base font-light text-[#777C75]">
            Longitudinal placement readiness across your practice drives.
          </p>
        </div>

        <button
          type="button"
          onClick={() => navigate('/selection')}
          className="btn-pill inline-flex items-center justify-center gap-2 bg-[#173D2B] px-6 py-3 text-sm font-normal text-[#FFFFFF] hover:bg-[#557B45] cursor-pointer"
        >
          <Play className="h-3.5 w-3.5 fill-current" />
          <span>New Practice Drive</span>
        </button>
      </header>

      {/* Error State */}
      {errorMsg && (
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border border-[#173D2B] bg-[#173D2B] p-5 text-[#FFFFFF]">
          <div className="flex items-center gap-2.5 text-sm font-light">
            <AlertCircle className="h-5 w-5 shrink-0 text-[#B9CBAA]" />
            <span>{errorMsg}</span>
          </div>
          <button
            type="button"
            onClick={handleRetry}
            className="btn-pill inline-flex items-center gap-1.5 self-start sm:self-auto border border-[#B9CBAA] px-4 py-2 text-xs font-normal text-[#FFFFFF] hover:bg-[#FFFFFF] hover:text-[#173D2B] cursor-pointer"
          >
            <RefreshCw className="h-3.5 w-3.5" />
            Retry
          </button>
        </div>
      )}

      {/* Empty State */}
      {!errorMsg && attempts.length === 0 && (
        <div className="border border-[#B9CBAA] bg-[#FFFFFF] p-12 text-center">
          <h2 className="font-editorial text-3xl font-light text-[#173D2B]">
            No practice attempts yet
          </h2>
          <p className="mx-auto mt-2 max-w-md text-sm font-light text-[#777C75]">
            Complete your first placement drive (Aptitude, Technical, and HR) to
            unlock your trend charts and attempt history.
          </p>
          <button
            type="button"
            onClick={() => navigate('/selection')}
            className="btn-pill mt-7 inline-flex items-center gap-2 bg-[#173D2B] px-7 py-3 text-sm font-normal text-[#FFFFFF] hover:bg-[#557B45] cursor-pointer"
          >
            <Play className="h-3.5 w-3.5 fill-current" />
            <span>Start Your First Drive</span>
          </button>
        </div>
      )}

      {/* Analytics Content */}
      {attempts.length > 0 && (
        <>
          {/* 4 Living Green Stat Cells */}
          <div className="grid grid-cols-1 border border-[#B9CBAA] bg-[#FFFFFF] sm:grid-cols-2 lg:grid-cols-4 divide-y sm:divide-y-0 sm:divide-x divide-[#B9CBAA]">
            <div className="p-6">
              <span className="text-[11px] font-medium uppercase tracking-[0.14em] text-[#777C75]">
                Total Attempts
              </span>
              <p className="mt-3 font-mono-num text-4xl font-light text-[#173D2B]">
                {stats.total}
              </p>
              <p className="mt-1 text-xs font-light text-[#777C75]">
                Practice drives logged
              </p>
            </div>

            <div className="p-6">
              <span className="text-[11px] font-medium uppercase tracking-[0.14em] text-[#777C75]">
                Best Score
              </span>
              <p className="mt-3 font-mono-num text-4xl font-light text-[#173D2B]">
                {stats.best}%
              </p>
              <p className="mt-1 text-xs font-light text-[#777C75]">Peak probability</p>
            </div>

            <div className="p-6">
              <span className="text-[11px] font-medium uppercase tracking-[0.14em] text-[#777C75]">
                Average Score
              </span>
              <p className="mt-3 font-mono-num text-4xl font-light text-[#557B45]">
                {stats.average}%
              </p>
              <p className="mt-1 text-xs font-light text-[#777C75]">Mean readiness</p>
            </div>

            <div className="p-6">
              <span className="text-[11px] font-medium uppercase tracking-[0.14em] text-[#777C75]">
                Improvement
              </span>
              <p className="mt-3 font-mono-num text-4xl font-light text-[#173D2B]">
                {stats.total < 2
                  ? 'Baseline'
                  : `${stats.improvement >= 0 ? '+' : ''}${stats.improvement}%`}
              </p>
              <p className="mt-1 text-xs font-light text-[#777C75]">
                {stats.total < 2 ? 'Complete 2+ drives' : 'Since first attempt'}
              </p>
            </div>
          </div>

          {/* Forest & Moss Green Trend Charts */}
          <div className="grid grid-cols-1 gap-8 lg:grid-cols-2">
            <section className="border border-[#B9CBAA] bg-[#FFFFFF] p-6">
              <div className="border-b border-[#B9CBAA]/60 pb-3 mb-5">
                <h2 className="text-xs font-medium uppercase tracking-[0.14em] text-[#173D2B]">
                  Selection Probability Trend
                </h2>
                <p className="mt-1 text-xs font-light text-[#777C75]">
                  Overall readiness percentage across attempts
                </p>
              </div>

              <div className="h-64 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart
                    data={chronological}
                    margin={{ top: 10, right: 16, left: -12, bottom: 4 }}
                  >
                    <CartesianGrid strokeDasharray="2 4" stroke="#E3EAE0" />
                    <XAxis
                      dataKey="attemptLabel"
                      tick={{ fill: '#173D2B', fontSize: 11 }}
                      axisLine={{ stroke: '#173D2B' }}
                    />
                    <YAxis
                      domain={[0, 100]}
                      unit="%"
                      tick={{ fill: '#777C75', fontSize: 11 }}
                      axisLine={false}
                      tickLine={false}
                    />
                    <Tooltip
                      contentStyle={{
                        borderRadius: '0px',
                        border: '1px solid #173D2B',
                        backgroundColor: '#FFFFFF',
                        boxShadow: 'none',
                        fontSize: '12px',
                      }}
                      formatter={(value) => [`${value}%`, 'Probability']}
                    />
                    <Line
                      type="monotone"
                      dataKey="probability"
                      stroke="#173D2B"
                      strokeWidth={2.5}
                      dot={{ r: 4, fill: '#557B45' }}
                      activeDot={{ r: 6 }}
                    />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            </section>

            <section className="border border-[#B9CBAA] bg-[#FFFFFF] p-6">
              <div className="border-b border-[#B9CBAA]/60 pb-3 mb-5">
                <h2 className="text-xs font-medium uppercase tracking-[0.14em] text-[#173D2B]">
                  Round Scores Comparison
                </h2>
                <p className="mt-1 text-xs font-light text-[#777C75]">
                  Aptitude, Technical, and HR progression over time
                </p>
              </div>

              <div className="h-64 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart
                    data={chronological}
                    margin={{ top: 10, right: 16, left: -12, bottom: 4 }}
                  >
                    <CartesianGrid strokeDasharray="2 4" stroke="#E3EAE0" />
                    <XAxis
                      dataKey="attemptLabel"
                      tick={{ fill: '#173D2B', fontSize: 11 }}
                      axisLine={{ stroke: '#173D2B' }}
                    />
                    <YAxis
                      domain={[0, 100]}
                      unit="%"
                      tick={{ fill: '#777C75', fontSize: 11 }}
                      axisLine={false}
                      tickLine={false}
                    />
                    <Tooltip
                      contentStyle={{
                        borderRadius: '0px',
                        border: '1px solid #173D2B',
                        backgroundColor: '#FFFFFF',
                        boxShadow: 'none',
                        fontSize: '12px',
                      }}
                      formatter={(value, name) => [`${value}%`, name]}
                    />
                    <Legend wrapperStyle={{ fontSize: '11px' }} />
                    <Line
                      type="monotone"
                      dataKey="aptitude"
                      name="Aptitude"
                      stroke="#173D2B"
                      strokeWidth={2}
                      dot={{ r: 3.5 }}
                    />
                    <Line
                      type="monotone"
                      dataKey="technical"
                      name="Technical"
                      stroke="#557B45"
                      strokeWidth={2}
                      dot={{ r: 3.5 }}
                    />
                    <Line
                      type="monotone"
                      dataKey="hr"
                      name="HR"
                      stroke="#777C75"
                      strokeWidth={2}
                      strokeDasharray="4 4"
                      dot={{ r: 3.5 }}
                    />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            </section>
          </div>

          {/* Past Attempts Table */}
          <section className="border border-[#B9CBAA] bg-[#FFFFFF] overflow-hidden">
            <div className="border-b border-[#B9CBAA] px-6 py-4">
              <h2 className="text-xs font-medium uppercase tracking-[0.16em] text-[#173D2B]">
                Past Attempts
              </h2>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-[#B9CBAA]/60 bg-[#F8F8F2] text-[11px] font-medium uppercase tracking-[0.14em] text-[#777C75]">
                  <tr>
                    <th className="px-6 py-3.5">Date</th>
                    <th className="px-4 py-3.5">Aptitude</th>
                    <th className="px-4 py-3.5">Technical</th>
                    <th className="px-4 py-3.5">HR</th>
                    <th className="px-4 py-3.5">Probability</th>
                    <th className="px-4 py-3.5">Verdict</th>
                    <th className="px-6 py-3.5 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#B9CBAA]/50">
                  {attempts.map((attempt) => {
                    const apt = attempt.roundScores?.aptitude ?? attempt.aptitude?.score ?? 0;
                    const tech = attempt.roundScores?.technical ?? attempt.technical?.score ?? 0;
                    const hr =
                      attempt.roundScores?.hr ??
                      Math.round(((attempt.hr?.score ?? 0) / 10) * 100);
                    const verdictClass =
                      VERDICT_BADGES[attempt.verdict] ||
                      VERDICT_BADGES['Needs Improvement'];

                    return (
                      <tr
                        key={attempt.driveId || attempt._id || attempt.createdAt}
                        className="hover:bg-[#F8F8F2]/80 transition-colors"
                      >
                        <td className="px-6 py-4 whitespace-nowrap text-xs font-mono-num text-[#20251F]">
                          {formatDateTime(attempt.createdAt)}
                        </td>
                        <td className="px-4 py-4 font-mono-num text-sm text-[#173D2B]">
                          {apt}%
                        </td>
                        <td className="px-4 py-4 font-mono-num text-sm text-[#173D2B]">
                          {tech}%
                        </td>
                        <td className="px-4 py-4 font-mono-num text-sm text-[#557B45]">
                          {hr}%
                        </td>
                        <td className="px-4 py-4 font-mono-num text-sm font-medium text-[#173D2B]">
                          {attempt.probability ?? 0}%
                        </td>
                        <td className="px-4 py-4 whitespace-nowrap">
                          <span
                            className={`inline-flex rounded-full border px-3 py-0.5 text-[11px] font-normal ${verdictClass}`}
                          >
                            {attempt.verdict || 'Needs Improvement'}
                          </span>
                        </td>
                        <td className="px-6 py-4 text-right whitespace-nowrap">
                          <button
                            type="button"
                            onClick={() => handleViewResult(attempt)}
                            className="btn-pill inline-flex items-center gap-1.5 border border-[#173D2B] bg-[#FFFFFF] px-4 py-1.5 text-xs font-normal text-[#173D2B] hover:bg-[#173D2B] hover:text-[#FFFFFF] cursor-pointer"
                          >
                            <Eye className="h-3.5 w-3.5" />
                            View Result
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </section>
        </>
      )}
    </div>
  );
}
