import { useEffect, useRef, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import html2canvas from 'html2canvas';
import { jsPDF } from 'jspdf';
import { ArrowLeft, Check, Download, RotateCcw } from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import ethosPhoto from '../assets/sylva/card-ethos.jpg';
import { fetchDriveHistory, fetchFinalResult } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useDrive } from '../context/DriveContext';
import { useToast } from '../context/ToastContext';
import ProgressStepper from '../components/ProgressStepper';
import CircularGauge from '../components/CircularGauge';
import PrintableReport from '../components/PrintableReport';
import { PageLoader, Spinner } from '../components/Spinner';

const VERDICT_BADGES = {
  'Highly Likely': 'bg-[#173D2B] text-[#FFFFFF] border-[#173D2B]',
  Moderate: 'bg-[#FFFFFF] text-[#173D2B] border-[#557B45]',
  'Needs Improvement': 'bg-[#F8F8F2] text-[#777C75] border-[#B9CBAA]',
};

const BAR_COLORS = ['#173D2B', '#557B45', '#777C75'];

const buildReportFromHistoricalAttempt = (attempt) => {
  if (attempt?.report) {
    return attempt.report;
  }

  const aptScore = attempt.roundScores?.aptitude ?? attempt.aptitude?.score ?? 0;
  const techScore = attempt.roundScores?.technical ?? attempt.technical?.score ?? 0;
  const hrOutOf10 = attempt.roundScores?.hrOutOf10 ?? attempt.hr?.score ?? 0;
  const hrPercent =
    attempt.roundScores?.hr ?? Math.round((hrOutOf10 / 10) * 100);

  const topicBreakdown = [];
  Object.entries(attempt.aptitude?.topicScores || {}).forEach(([topic, data]) => {
    topicBreakdown.push({
      topic,
      round: 'Aptitude',
      percentage: typeof data === 'number' ? data : (data?.percentage ?? 0),
    });
  });
  Object.entries(attempt.technical?.topicScores || {}).forEach(([topic, data]) => {
    topicBreakdown.push({
      topic,
      round: 'Technical',
      percentage: typeof data === 'number' ? data : (data?.percentage ?? 0),
    });
  });

  const areasToImprove = (attempt.weakAreas || []).map((w) => ({
    title: `${w.area}${w.score ? ` (${w.score})` : ''}`,
    suggestion: w.suggestion || 'Review this area with timed practice.',
  }));

  return {
    selectionProbability: attempt.probability ?? 0,
    verdict: attempt.verdict || 'Needs Improvement',
    roundScores: [
      { round: 'Aptitude', score: aptScore, fullMark: 100 },
      { round: 'Technical', score: techScore, fullMark: 100 },
      { round: 'HR', score: hrPercent, fullMark: 100 },
    ],
    topicBreakdown,
    hrDetails: attempt.hr
      ? {
          scoreOutOf10: hrOutOf10,
          contentScore: attempt.hr.contentScore ?? null,
          feedback: attempt.hr.feedback || [],
          speech: attempt.hr.speech || { usedVoice: false },
        }
      : null,
    strengths: [
      {
        title: 'Completed Mock Placement Drive',
        suggestion:
          'Compare this attempt with newer runs in Analytics to track score growth.',
      },
    ],
    areasToImprove:
      areasToImprove.length > 0
        ? areasToImprove
        : [
            {
              title: 'Consistency Across All 3 Rounds',
              suggestion: 'Aim for 80%+ across Aptitude, Technical, and HR.',
            },
          ],
    generatedAt: attempt.createdAt,
  };
};

export default function ResultPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const { user } = useAuth();
  const { roundResults, resetDrive, startFullDriveMode } = useDrive();
  const { showToast } = useToast();

  const historicalAttempt = location.state?.historicalAttempt || null;

  const [report, setReport] = useState(null);
  const [history, setHistory] = useState([]);
  const [loading, setLoading] = useState(true);
  const [generatingPdf, setGeneratingPdf] = useState(false);

  const printableRef = useRef(null);

  useEffect(() => {
    let active = true;
    const loadResultAndHistory = async () => {
      try {
        const finalReport = historicalAttempt
          ? buildReportFromHistoricalAttempt(historicalAttempt)
          : await fetchFinalResult(roundResults);

        const pastAttempts = await fetchDriveHistory().catch(() => []);

        if (!active) return;
        setReport(finalReport);
        setHistory(pastAttempts);
      } catch (err) {
        if (!active) return;
        showToast(
          err?.response?.data?.message || 'Failed to generate final report.',
          'error'
        );
      } finally {
        if (active) setLoading(false);
      }
    };

    loadResultAndHistory();
    return () => {
      active = false;
    };
  }, [historicalAttempt, roundResults, showToast]);

  const handleRetakeDrive = () => {
    resetDrive();
    startFullDriveMode(true);
    showToast('Drive reset. Starting fresh from Round 1!', 'info');
    navigate('/round/aptitude');
  };

  const handleDownloadPdf = async () => {
    if (!printableRef.current || generatingPdf) return;

    setGeneratingPdf(true);
    try {
      if (document.fonts?.ready) {
        await document.fonts.ready;
      }
      await new Promise((resolve) =>
        requestAnimationFrame(() => requestAnimationFrame(resolve))
      );
      await new Promise((resolve) => setTimeout(resolve, 450));

      const canvas = await html2canvas(printableRef.current, {
        scale: 2,
        useCORS: true,
        backgroundColor: '#ffffff',
        logging: false,
      });

      const pdf = new jsPDF('p', 'mm', 'a4');
      const pageWidthMm = pdf.internal.pageSize.getWidth();
      const pageHeightMm = pdf.internal.pageSize.getHeight();

      const pxPerMm = canvas.width / pageWidthMm;
      const pageHeightPx = Math.floor(pageHeightMm * pxPerMm);

      let offsetY = 0;
      let pageIndex = 0;

      while (offsetY < canvas.height) {
        const sliceHeightPx = Math.min(pageHeightPx, canvas.height - offsetY);
        const pageCanvas = document.createElement('canvas');
        pageCanvas.width = canvas.width;
        pageCanvas.height = sliceHeightPx;

        const ctx = pageCanvas.getContext('2d');
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(0, 0, pageCanvas.width, pageCanvas.height);
        ctx.drawImage(
          canvas,
          0,
          offsetY,
          canvas.width,
          sliceHeightPx,
          0,
          0,
          canvas.width,
          sliceHeightPx
        );

        const imgData = pageCanvas.toDataURL('image/png');
        const sliceHeightMm = sliceHeightPx / pxPerMm;

        if (pageIndex > 0) {
          pdf.addPage();
        }
        pdf.addImage(imgData, 'PNG', 0, 0, pageWidthMm, sliceHeightMm);

        offsetY += sliceHeightPx;
        pageIndex += 1;
      }

      const safeName = (user?.name || 'Candidate')
        .trim()
        .replace(/[^a-zA-Z0-9]+/g, '_')
        .replace(/^_|_$/g, '');
      const dateStr = new Date().toISOString().slice(0, 10);
      pdf.save(`HireReady_Report_${safeName || 'Candidate'}_${dateStr}.pdf`);

      showToast('PDF report downloaded!', 'success');
    } catch (err) {
      console.error('PDF generation failed:', err);
      showToast('Failed to generate PDF report. Please try again.', 'error');
    } finally {
      setGeneratingPdf(false);
    }
  };

  if (loading || !report) {
    return <PageLoader message="Calculating your placement readiness..." />;
  }

  const verdictBadge =
    VERDICT_BADGES[report.verdict] || VERDICT_BADGES['Needs Improvement'];

  return (
    <div className="animate-page-enter space-y-12">
      {/* Hidden Print-Styled A4 Report for html2canvas + jsPDF */}
      <PrintableReport
        ref={printableRef}
        report={report}
        user={user}
        history={history}
      />

      <div className="border-b border-[#B9CBAA]/60 pb-4">
        <ProgressStepper currentStep="result" />
      </div>

      {/* Editorial Headline + Actions */}
      <section className="space-y-8 border-b border-[#173D2B] pb-10">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <span className="text-[11px] font-medium uppercase tracking-[0.2em] text-[#557B45]">
            {historicalAttempt ? 'Historical Attempt Report' : 'Final Performance Report'}
            {user?.name ? ` • ${user.name}` : ''}
          </span>

          <span
            className={`rounded-full border px-4 py-1 text-xs font-medium uppercase tracking-[0.12em] ${verdictBadge}`}
          >
            {report.verdict}
          </span>
        </div>

        <h1 className="font-editorial text-[40px] sm:text-[58px] lg:text-[66px] font-light leading-[1.02] tracking-[-0.015em] text-[#173D2B]">
          Readiness, measured in full.
        </h1>

        <div className="flex flex-wrap items-center gap-3 pt-1">
          <button
            type="button"
            disabled={generatingPdf}
            onClick={handleDownloadPdf}
            className="btn-pill inline-flex items-center gap-2 border border-[#173D2B] bg-[#FFFFFF] px-6 py-3 text-sm font-normal text-[#173D2B] hover:bg-[#173D2B] hover:text-[#FFFFFF] disabled:opacity-50 cursor-pointer"
          >
            {generatingPdf ? (
              <>
                <Spinner size="sm" />
                <span>Generating PDF...</span>
              </>
            ) : (
              <>
                <Download className="h-4 w-4" />
                <span>Download Report (PDF)</span>
              </>
            )}
          </button>

          <button
            type="button"
            onClick={() => navigate('/selection')}
            className="btn-pill inline-flex items-center gap-2 border border-[#B9CBAA] bg-[#FFFFFF] px-6 py-3 text-sm font-normal text-[#20251F] hover:border-[#173D2B] hover:text-[#173D2B] cursor-pointer"
          >
            <ArrowLeft className="h-4 w-4" />
            <span>Return to Dashboard</span>
          </button>

          <button
            type="button"
            onClick={handleRetakeDrive}
            className="btn-pill inline-flex items-center gap-2 bg-[#173D2B] px-7 py-3 text-sm font-normal text-[#FFFFFF] hover:bg-[#557B45] cursor-pointer"
          >
            <RotateCcw className="h-4 w-4" />
            <span>Retake Drive</span>
          </button>
        </div>
      </section>

      {/* Atmospheric Living Green Banner */}
      <section className="grid grid-cols-1 border border-[#B9CBAA] bg-[#FFFFFF] lg:grid-cols-12">
        <div className="lg:col-span-6 overflow-hidden bg-[#20251F]">
          <img
            src={ethosPhoto}
            alt="Living moss and forest stones"
            className="h-52 sm:h-60 w-full object-cover"
          />
        </div>
        <div className="lg:col-span-6 flex flex-col justify-between p-7 sm:p-8">
          <span className="text-[11px] font-medium uppercase tracking-[0.18em] text-[#557B45]">
            Composite Evaluation
          </span>
          <p className="my-3 font-editorial text-2xl sm:text-3xl font-light text-[#173D2B]">
            Your preparation across Aptitude, Technical, and HR combined.
          </p>
          <p className="text-sm font-light leading-relaxed text-[#777C75]">
            Review your round-wise scores, topic precision, vocal delivery
            analytics, and prioritized improvement notes below.
          </p>
        </div>
      </section>

      {/* Selection Probability Gauge + Living Green Round-Wise Chart */}
      <section className="grid grid-cols-1 gap-8 border-b border-[#B9CBAA] pb-12 lg:grid-cols-12">
        <div className="lg:col-span-5 flex flex-col items-center justify-between border border-[#B9CBAA] bg-[#FFFFFF] p-7 text-center">
          <div className="w-full flex items-center justify-between border-b border-[#B9CBAA]/60 pb-3">
            <span className="text-xs font-medium uppercase tracking-[0.14em] text-[#173D2B]">
              Selection Probability
            </span>
            <span className="font-mono-num text-xs text-[#557B45]">
              Weighted Score
            </span>
          </div>

          <div className="my-8">
            <CircularGauge
              percentage={report.selectionProbability}
              verdict={report.verdict}
            />
          </div>

          <div className="w-full grid grid-cols-3 border-t border-[#B9CBAA]/60 pt-4 text-xs">
            {report.roundScores.map((item) => (
              <div key={item.round}>
                <p className="uppercase tracking-[0.1em] text-[#777C75]">
                  {item.round}
                </p>
                <p className="mt-1 font-mono-num text-lg font-light text-[#173D2B]">
                  {item.score}%
                </p>
              </div>
            ))}
          </div>
        </div>

        <div className="lg:col-span-7 flex flex-col justify-between border border-[#B9CBAA] bg-[#FFFFFF] p-7">
          <div className="border-b border-[#B9CBAA]/60 pb-3 mb-6">
            <h2 className="text-xs font-medium uppercase tracking-[0.14em] text-[#173D2B]">
              Performance Charts
            </h2>
            <p className="mt-1 text-xs font-light text-[#777C75]">
              Score breakdown across Aptitude, Technical, and HR Interview
            </p>
          </div>

          <div className="h-72 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={report.roundScores}
                margin={{ top: 12, right: 16, left: -12, bottom: 4 }}
              >
                <CartesianGrid strokeDasharray="2 4" stroke="#E3EAE0" vertical={false} />
                <XAxis
                  dataKey="round"
                  tick={{ fill: '#173D2B', fontSize: 12, fontWeight: 400 }}
                  axisLine={{ stroke: '#173D2B' }}
                  tickLine={false}
                />
                <YAxis
                  domain={[0, 100]}
                  tick={{ fill: '#777C75', fontSize: 11 }}
                  axisLine={false}
                  tickLine={false}
                  unit="%"
                />
                <Tooltip
                  cursor={{ fill: '#F8F8F2' }}
                  contentStyle={{
                    borderRadius: '0px',
                    border: '1px solid #173D2B',
                    backgroundColor: '#FFFFFF',
                    boxShadow: 'none',
                    fontSize: '12px',
                  }}
                  formatter={(value) => [`${value}%`, 'Score']}
                />
                <Bar dataKey="score" radius={[0, 0, 0, 0]} maxBarSize={64}>
                  {report.roundScores.map((entry, idx) => (
                    <Cell
                      key={entry.round}
                      fill={BAR_COLORS[idx % BAR_COLORS.length]}
                    />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </section>

      {/* Topic-Wise Precision */}
      {report.topicBreakdown?.length > 0 && (
        <section className="border border-[#B9CBAA] bg-[#FFFFFF] p-7 space-y-5">
          <div className="flex items-center justify-between border-b border-[#B9CBAA]/60 pb-3">
            <h2 className="text-xs font-medium uppercase tracking-[0.16em] text-[#173D2B]">
              Topic-Wise Breakdown
            </h2>
            <span className="font-mono-num text-xs text-[#777C75]">
              Aptitude &amp; Technical
            </span>
          </div>

          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
            {report.topicBreakdown.map((item) => {
              const pct = Math.max(0, Math.min(100, item.percentage ?? 0));
              return (
                <div key={`${item.round}-${item.topic}`} className="space-y-1.5">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-normal text-[#20251F]">
                      {item.topic}{' '}
                      <span className="text-[#777C75]">({item.round})</span>
                    </span>
                    <span className="font-mono-num font-medium text-[#173D2B]">
                      {pct}%
                    </span>
                  </div>
                  <div className="h-1.5 w-full bg-[#E3EAE0] overflow-hidden">
                    <div
                      className="h-full bg-[#557B45]"
                      style={{ width: `${Math.max(4, pct)}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* HR Speech Analytics / Delivery Analysis */}
      {report.hrDetails && (
        <section className="border border-[#B9CBAA] bg-[#FFFFFF] p-7 space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#B9CBAA]/60 pb-4">
            <div>
              <h2 className="text-xs font-medium uppercase tracking-[0.16em] text-[#173D2B]">
                Speech Analytics &amp; Delivery
              </h2>
              <p className="mt-1 text-xs font-light text-[#777C75]">
                {report.hrDetails.speech?.usedVoice
                  ? 'HR Round combines 70% content rubric + 30% vocal delivery'
                  : 'HR Round evaluated on content rubric alone'}
              </p>
            </div>

            {report.hrDetails.speech?.usedVoice ? (
              <div className="flex flex-wrap items-center gap-2">
                {report.hrDetails.contentScore != null && (
                  <span className="rounded-full border border-[#B9CBAA] bg-[#F8F8F2] px-3 py-1 font-mono-num text-xs text-[#20251F]">
                    Content {report.hrDetails.contentScore}/10
                  </span>
                )}
                <span className="rounded-full bg-[#173D2B] px-3.5 py-1 font-mono-num text-xs font-normal text-[#FFFFFF]">
                  Delivery {report.hrDetails.speech.deliveryScore ?? 0}/10
                </span>
              </div>
            ) : (
              <span className="rounded-full border border-[#B9CBAA] px-3.5 py-1 text-xs font-light text-[#777C75]">
                Delivery not measured
              </span>
            )}
          </div>

          {report.hrDetails.speech?.usedVoice ? (
            <div className="space-y-6">
              <div className="grid grid-cols-2 sm:grid-cols-4 border border-[#B9CBAA] divide-y sm:divide-y-0 sm:divide-x divide-[#B9CBAA]">
                <div className="p-4">
                  <p className="text-[11px] uppercase tracking-[0.12em] text-[#777C75]">
                    Duration
                  </p>
                  <p className="mt-1 font-mono-num text-2xl font-light text-[#173D2B]">
                    {report.hrDetails.speech.durationSec || 0}s
                  </p>
                </div>

                <div className="p-4">
                  <p className="text-[11px] uppercase tracking-[0.12em] text-[#777C75]">
                    Pace (WPM)
                  </p>
                  <p className="mt-1 font-mono-num text-2xl font-light text-[#173D2B]">
                    {report.hrDetails.speech.wpm || 0}
                  </p>
                  {report.hrDetails.speech.breakdown && (
                    <p className="mt-0.5 font-mono-num text-[11px] text-[#557B45]">
                      {report.hrDetails.speech.breakdown.pace}/4
                    </p>
                  )}
                </div>

                <div className="p-4">
                  <p className="text-[11px] uppercase tracking-[0.12em] text-[#777C75]">
                    Filler Words
                  </p>
                  <p className="mt-1 font-mono-num text-2xl font-light text-[#557B45]">
                    {report.hrDetails.speech.fillerCount || 0}
                  </p>
                  <p className="mt-0.5 truncate text-[11px] text-[#777C75]">
                    {report.hrDetails.speech.fillerWords?.length
                      ? report.hrDetails.speech.fillerWords.join(', ')
                      : 'None'}
                    {report.hrDetails.speech.breakdown
                      ? ` • ${report.hrDetails.speech.breakdown.fillers}/3`
                      : ''}
                  </p>
                </div>

                <div className="p-4">
                  <p className="text-[11px] uppercase tracking-[0.12em] text-[#777C75]">
                    Long Pauses (&gt;3s)
                  </p>
                  <p className="mt-1 font-mono-num text-2xl font-light text-[#557B45]">
                    {report.hrDetails.speech.pauseCount || 0}
                  </p>
                  {report.hrDetails.speech.breakdown && (
                    <p className="mt-0.5 font-mono-num text-[11px] text-[#557B45]">
                      {report.hrDetails.speech.breakdown.pauses}/3
                    </p>
                  )}
                </div>
              </div>

              {report.hrDetails.speech.tips?.length > 0 ? (
                <div className="border-t border-[#B9CBAA]/60 pt-4 space-y-2">
                  <p className="text-[11px] font-medium uppercase tracking-[0.14em] text-[#173D2B]">
                    Delivery Improvement Tips
                  </p>
                  <ul className="space-y-1.5">
                    {report.hrDetails.speech.tips.map((tip, idx) => (
                      <li
                        key={idx}
                        className="text-xs font-light leading-relaxed text-[#777C75]"
                      >
                        — {tip}
                      </li>
                    ))}
                  </ul>
                </div>
              ) : (
                <div className="flex items-center gap-2 border border-[#173D2B] bg-[#F8F8F2] px-4 py-3 text-xs font-normal text-[#173D2B]">
                  <Check className="h-4 w-4 text-[#557B45]" />
                  <span>
                    Vocal pace, filler control, and fluency all scored full marks.
                  </span>
                </div>
              )}
            </div>
          ) : (
            <p className="text-sm font-light text-[#777C75]">
              Delivery not measured because this response was typed without voice
              input.
            </p>
          )}
        </section>
      )}

      {/* Strengths & Improvement Areas */}
      <section className="grid grid-cols-1 gap-8 md:grid-cols-2">
        <div className="border border-[#B9CBAA] bg-[#FFFFFF] p-7">
          <h2 className="border-b border-[#B9CBAA]/60 pb-3 text-xs font-medium uppercase tracking-[0.16em] text-[#173D2B]">
            Strengths
          </h2>
          <ul className="mt-5 divide-y divide-[#B9CBAA]/55">
            {report.strengths.map((item, idx) => (
              <li key={idx} className="py-4 first:pt-0 last:pb-0">
                <p className="font-editorial text-xl font-light text-[#173D2B]">
                  {item.title}
                </p>
                <p className="mt-1.5 text-xs font-light leading-relaxed text-[#777C75]">
                  <span className="font-medium text-[#557B45]">Note: </span>
                  {item.suggestion}
                </p>
              </li>
            ))}
          </ul>
        </div>

        <div className="border border-[#B9CBAA] bg-[#FFFFFF] p-7">
          <h2 className="border-b border-[#B9CBAA]/60 pb-3 text-xs font-medium uppercase tracking-[0.16em] text-[#173D2B]">
            Improvement Areas
          </h2>
          <ul className="mt-5 divide-y divide-[#B9CBAA]/55">
            {report.areasToImprove.map((item, idx) => (
              <li key={idx} className="py-4 first:pt-0 last:pb-0">
                <p className="font-editorial text-xl font-light text-[#173D2B]">
                  {item.title}
                </p>
                <p className="mt-1.5 text-xs font-light leading-relaxed text-[#777C75]">
                  <span className="font-medium text-[#557B45]">Suggestion: </span>
                  {item.suggestion}
                </p>
              </li>
            ))}
          </ul>
        </div>
      </section>
    </div>
  );
}
