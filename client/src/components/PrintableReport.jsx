import { forwardRef } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Line,
  LineChart,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';

// Explicit hex/rgb colors used throughout because html2canvas cannot parse Tailwind v4 oklch().
const BAR_COLORS = ['#173D2B', '#557B45', '#777C75'];

const getVerdictColors = (verdict) => {
  if (verdict === 'Highly Likely') {
    return {
      stroke: '#173D2B',
      track: '#E3EAE0',
      bg: '#173D2B',
      border: '#173D2B',
      text: '#FFFFFF',
    };
  }
  if (verdict === 'Moderate') {
    return {
      stroke: '#557B45',
      track: '#E3EAE0',
      bg: '#FFFFFF',
      border: '#557B45',
      text: '#173D2B',
    };
  }
  return {
    stroke: '#777C75',
    track: '#E3EAE0',
    bg: '#F8F8F2',
    border: '#B9CBAA',
    text: '#777C75',
  };
};

const getProgressBarColor = (pct) => {
  if (pct >= 70) return { bar: '#173D2B', track: '#E3EAE0', text: '#173D2B' };
  if (pct >= 45) return { bar: '#557B45', track: '#E3EAE0', text: '#557B45' };
  return { bar: '#777C75', track: '#E5E7EB', text: '#20251F' };
};

const formatDate = (isoString) => {
  const date = isoString ? new Date(isoString) : new Date();
  return date.toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
};

const PrintableReport = forwardRef(function PrintableReport(
  { report, user, history = [] },
  ref
) {
  if (!report) return null;

  const pct = Math.max(0, Math.min(100, Math.round(report.selectionProbability || 0)));
  const verdictColors = getVerdictColors(report.verdict);

  const gaugeSize = 160;
  const strokeWidth = 12;
  const radius = (gaugeSize - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference - (pct / 100) * circumference;

  const sortedHistory = [...history]
    .sort((a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime())
    .map((item, idx) => ({
      attempt: `#${idx + 1}`,
      probability: item.probability ?? 0,
    }));

  const topicBreakdown = report.topicBreakdown || [];
  const hrFeedback = report.hrDetails?.feedback || [];
  const speech = report.hrDetails?.speech || { usedVoice: false };

  return (
    <div
      ref={ref}
      aria-hidden="true"
      style={{
        position: 'fixed',
        left: '-9999px',
        top: 0,
        width: '794px',
        backgroundColor: '#F8F8F2',
        color: '#20251F',
        fontFamily: "'Lexend', Arial, sans-serif",
        padding: '36px 40px',
        boxSizing: 'border-box',
      }}
    >
      {/* Living Green Header Banner */}
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          background: 'linear-gradient(135deg, #173D2B 0%, #557B45 100%)',
          color: '#FFFFFF',
          borderRadius: '0px',
          padding: '22px 26px',
          marginBottom: '22px',
          border: '1px solid #173D2B',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '14px' }}>
          <div
            style={{
              width: '40px',
              height: '40px',
              borderRadius: '8px',
              backgroundColor: '#EEF1E7',
              color: '#173D2B',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <svg width="20" height="20" viewBox="0 0 22 24" fill="currentColor">
              <path d="M11 1.3c-2.1 0-3.95 1.2-4.75 2.95C3.95 4.55 2.3 6.25 2.3 8.35c0 2.3 1.9 4.2 4.3 4.2h8.8c2.4 0 4.3-1.9 4.3-4.2 0-2.1-1.65-3.8-4-4.1C14.95 2.5 13.1 1.3 11 1.3Z" />
              <path d="M9.6 12.55h2.8v4.2c1.35.3 2.45 1.15 3.15 2.4-1.35.4-2.4.15-3.15-.4v4.15H9.6v-4.15c-.75.55-1.8.8-3.15.4.7-1.25 1.8-2.1 3.15-2.4v-4.2Z" />
            </svg>
          </div>
          <div>
            <div style={{ fontSize: '20px', fontWeight: 500, letterSpacing: '-0.2px' }}>
              HireReady
            </div>
            <div style={{ fontSize: '12px', color: '#B9CBAA', fontWeight: 400, marginTop: '2px' }}>
              Placement Readiness Report
            </div>
          </div>
        </div>

        <div style={{ textAlign: 'right', fontSize: '12px', lineHeight: 1.55 }}>
          <div style={{ fontWeight: 500, fontSize: '14px' }}>
            {user?.name || 'Candidate'}
          </div>
          <div style={{ color: '#F8F8F2' }}>{user?.email || 'candidate@gmail.com'}</div>
          <div style={{ color: '#B9CBAA', marginTop: '2px' }}>
            Date: {formatDate(report.generatedAt)}
          </div>
        </div>
      </div>

      {/* Summary Row: Gauge + Round Scores */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: '240px 1fr',
          gap: '18px',
          marginBottom: '20px',
        }}
      >
        {/* Circular Gauge Card */}
        <div
          style={{
            border: '1px solid #B9CBAA',
            padding: '18px',
            backgroundColor: '#FFFFFF',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
            textAlign: 'center',
          }}
        >
          <div style={{ position: 'relative', width: `${gaugeSize}px`, height: `${gaugeSize}px` }}>
            <svg
              width={gaugeSize}
              height={gaugeSize}
              viewBox={`0 0 ${gaugeSize} ${gaugeSize}`}
              style={{ transform: 'rotate(-90deg)' }}
            >
              <circle
                cx={gaugeSize / 2}
                cy={gaugeSize / 2}
                r={radius}
                fill="none"
                stroke={verdictColors.track}
                strokeWidth={strokeWidth}
              />
              <circle
                cx={gaugeSize / 2}
                cy={gaugeSize / 2}
                r={radius}
                fill="none"
                stroke={verdictColors.stroke}
                strokeWidth={strokeWidth}
                strokeLinecap="round"
                strokeDasharray={circumference}
                strokeDashoffset={offset}
              />
            </svg>
            <div
              style={{
                position: 'absolute',
                inset: 0,
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <span style={{ fontSize: '30px', fontWeight: 500, color: '#173D2B' }}>
                {pct}%
              </span>
              <span style={{ fontSize: '10px', fontWeight: 500, color: '#777C75', textTransform: 'uppercase' }}>
                Probability
              </span>
            </div>
          </div>

          <div
            style={{
              marginTop: '10px',
              padding: '5px 14px',
              borderRadius: '999px',
              backgroundColor: verdictColors.bg,
              border: `1px solid ${verdictColors.border}`,
              color: verdictColors.text,
              fontSize: '12px',
              fontWeight: 500,
            }}
          >
            {report.verdict}
          </div>
        </div>

        {/* Bar Chart Card */}
        <div
          style={{
            border: '1px solid #B9CBAA',
            padding: '16px 18px',
            backgroundColor: '#FFFFFF',
          }}
        >
          <div style={{ fontSize: '14px', fontWeight: 500, color: '#173D2B', marginBottom: '4px' }}>
            Round-by-Round Scores (%)
          </div>
          <div style={{ fontSize: '11px', color: '#777C75', marginBottom: '10px' }}>
            Performance across Aptitude, Technical, and HR interviews
          </div>
          <BarChart
            width={415}
            height={175}
            data={report.roundScores || []}
            margin={{ top: 8, right: 12, left: -16, bottom: 0 }}
          >
            <CartesianGrid strokeDasharray="3 3" stroke="#E3EAE0" vertical={false} />
            <XAxis
              dataKey="round"
              tick={{ fill: '#173D2B', fontSize: 12, fontWeight: 500 }}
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
            <Tooltip />
            <Bar
              dataKey="score"
              radius={[0, 0, 0, 0]}
              maxBarSize={56}
              isAnimationActive={false}
            >
              {(report.roundScores || []).map((entry, idx) => (
                <Cell key={entry.round} fill={BAR_COLORS[idx % BAR_COLORS.length]} />
              ))}
            </Bar>
          </BarChart>
        </div>
      </div>

      {/* Topic-Wise Breakdown */}
      <div
        style={{
          border: '1px solid #B9CBAA',
          padding: '18px 20px',
          marginBottom: '20px',
          backgroundColor: '#FFFFFF',
        }}
      >
        <div style={{ fontSize: '14px', fontWeight: 500, color: '#173D2B', marginBottom: '12px' }}>
          Topic-Wise Breakdown
        </div>
        {topicBreakdown.length > 0 ? (
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px 22px' }}>
            {topicBreakdown.map((item) => {
              const colors = getProgressBarColor(item.percentage);
              return (
                <div key={`${item.round}-${item.topic}`}>
                  <div
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      fontSize: '12px',
                      fontWeight: 500,
                      marginBottom: '5px',
                    }}
                  >
                    <span style={{ color: '#20251F' }}>
                      {item.topic}{' '}
                      <span style={{ color: '#777C75', fontWeight: 400 }}>
                        ({item.round})
                      </span>
                    </span>
                    <span style={{ color: colors.text }}>{item.percentage}%</span>
                  </div>
                  <div
                    style={{
                      height: '7px',
                      width: '100%',
                      backgroundColor: colors.track,
                      overflow: 'hidden',
                    }}
                  >
                    <div
                      style={{
                        height: '100%',
                        width: `${Math.max(4, Math.min(100, item.percentage))}%`,
                        backgroundColor: colors.bar,
                      }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        ) : (
          <div style={{ fontSize: '12px', color: '#777C75' }}>
            Complete Aptitude or Technical rounds to generate topic-level breakdowns.
          </div>
        )}
      </div>

      {/* Strengths & Areas to Improve */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: '1fr 1fr',
          gap: '16px',
          marginBottom: '20px',
        }}
      >
        <div
          style={{
            border: '1px solid #B9CBAA',
            backgroundColor: '#FFFFFF',
            padding: '16px',
          }}
        >
          <div style={{ fontSize: '13px', fontWeight: 500, color: '#173D2B', marginBottom: '10px', textTransform: 'uppercase', letterSpacing: '0.08em' }}>
            Strengths
          </div>
          {(report.strengths || []).map((item, idx) => (
            <div
              key={idx}
              style={{
                backgroundColor: '#F8F8F2',
                padding: '10px 12px',
                marginBottom: '8px',
                border: '1px solid #B9CBAA',
              }}
            >
              <div style={{ fontSize: '12px', fontWeight: 500, color: '#173D2B' }}>
                {item.title}
              </div>
              <div style={{ fontSize: '11px', color: '#777C75', marginTop: '3px', lineHeight: 1.45 }}>
                <strong style={{ color: '#557B45' }}>Note: </strong>
                {item.suggestion}
              </div>
            </div>
          ))}
        </div>

        <div
          style={{
            border: '1px solid #B9CBAA',
            backgroundColor: '#FFFFFF',
            padding: '16px',
          }}
        >
          <div style={{ fontSize: '13px', fontWeight: 500, color: '#173D2B', marginBottom: '10px', textTransform: 'uppercase', letterSpacing: '0.08em' }}>
            Improvement Areas
          </div>
          {(report.areasToImprove || []).map((item, idx) => (
            <div
              key={idx}
              style={{
                backgroundColor: '#F8F8F2',
                padding: '10px 12px',
                marginBottom: '8px',
                border: '1px solid #B9CBAA',
              }}
            >
              <div style={{ fontSize: '12px', fontWeight: 500, color: '#173D2B' }}>
                {item.title}
              </div>
              <div style={{ fontSize: '11px', color: '#777C75', marginTop: '3px', lineHeight: 1.45 }}>
                <strong style={{ color: '#557B45' }}>Suggestion: </strong>
                {item.suggestion}
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* HR Section */}
      <div
        style={{
          border: '1px solid #B9CBAA',
          padding: '18px 20px',
          marginBottom: '20px',
          backgroundColor: '#FFFFFF',
        }}
      >
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            marginBottom: '12px',
          }}
        >
          <div style={{ fontSize: '14px', fontWeight: 500, color: '#173D2B' }}>
            HR Round Evaluation &amp; Speech Analytics
          </div>
          {report.hrDetails && (
            <div style={{ fontSize: '12px', fontWeight: 500, color: '#557B45' }}>
              HR Score: {report.hrDetails.scoreOutOf10 ?? 0}/10
            </div>
          )}
        </div>

        {hrFeedback.length > 0 && (
          <div style={{ marginBottom: '14px' }}>
            <div style={{ fontSize: '12px', fontWeight: 500, color: '#20251F', marginBottom: '8px' }}>
              Content Rubric Feedback
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px' }}>
              {hrFeedback.map((c) => (
                <div
                  key={c.criterion}
                  style={{
                    backgroundColor: '#F8F8F2',
                    border: '1px solid #B9CBAA',
                    padding: '9px 11px',
                  }}
                >
                  <div
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      fontSize: '11px',
                      fontWeight: 500,
                      color: '#173D2B',
                    }}
                  >
                    <span>{c.criterion}</span>
                    <span style={{ color: '#557B45' }}>
                      {c.score}/{c.maxScore}
                    </span>
                  </div>
                  <div style={{ fontSize: '10.5px', color: '#777C75', marginTop: '3px', lineHeight: 1.4 }}>
                    {c.comment}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Delivery Analysis */}
        <div
          style={{
            backgroundColor: '#F8F8F2',
            border: '1px solid #B9CBAA',
            padding: '12px 14px',
          }}
        >
          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              marginBottom: '8px',
            }}
          >
            <span style={{ fontSize: '12px', fontWeight: 500, color: '#173D2B' }}>
              Delivery Analysis
            </span>
            <span style={{ fontSize: '12px', fontWeight: 500, color: '#557B45' }}>
              {speech.usedVoice
                ? `Delivery Score: ${speech.deliveryScore ?? 0}/10`
                : 'Delivery not measured'}
            </span>
          </div>

          {speech.usedVoice ? (
            <>
              <div
                style={{
                  display: 'grid',
                  gridTemplateColumns: 'repeat(4, 1fr)',
                  gap: '10px',
                  fontSize: '11px',
                  marginBottom: speech.tips?.length ? '8px' : 0,
                }}
              >
                <div style={{ backgroundColor: '#FFFFFF', border: '1px solid #B9CBAA', padding: '8px' }}>
                  <div style={{ color: '#777C75' }}>Duration</div>
                  <div style={{ fontWeight: 500, color: '#173D2B', marginTop: '2px' }}>
                    {speech.durationSec || 0}s
                  </div>
                </div>
                <div style={{ backgroundColor: '#FFFFFF', border: '1px solid #B9CBAA', padding: '8px' }}>
                  <div style={{ color: '#777C75' }}>Pace</div>
                  <div style={{ fontWeight: 500, color: '#173D2B', marginTop: '2px' }}>
                    {speech.wpm || 0} WPM
                  </div>
                </div>
                <div style={{ backgroundColor: '#FFFFFF', border: '1px solid #B9CBAA', padding: '8px' }}>
                  <div style={{ color: '#777C75' }}>Fillers</div>
                  <div style={{ fontWeight: 500, color: '#173D2B', marginTop: '2px' }}>
                    {speech.fillerCount || 0}
                    {speech.fillerWords?.length ? ` (${speech.fillerWords.join(', ')})` : ''}
                  </div>
                </div>
                <div style={{ backgroundColor: '#FFFFFF', border: '1px solid #B9CBAA', padding: '8px' }}>
                  <div style={{ color: '#777C75' }}>Pauses (&gt;3s)</div>
                  <div style={{ fontWeight: 500, color: '#173D2B', marginTop: '2px' }}>
                    {speech.pauseCount || 0}
                  </div>
                </div>
              </div>
              {speech.tips?.length > 0 && (
                <div style={{ fontSize: '11px', color: '#20251F', lineHeight: 1.45 }}>
                  <strong style={{ color: '#557B45' }}>Tips: </strong>
                  {speech.tips.join(' • ')}
                </div>
              )}
            </>
          ) : (
            <div style={{ fontSize: '11px', color: '#777C75' }}>
              Typed response only — vocal pace, fillers, and pauses were not recorded.
            </div>
          )}
        </div>
      </div>

      {/* Progress Trend Line Chart */}
      {sortedHistory.length >= 2 && (
        <div
          style={{
            border: '1px solid #B9CBAA',
            padding: '18px 20px',
            marginBottom: '20px',
            backgroundColor: '#FFFFFF',
          }}
        >
          <div style={{ fontSize: '14px', fontWeight: 500, color: '#173D2B', marginBottom: '4px' }}>
            Selection Probability Trend ({sortedHistory.length} Attempts)
          </div>
          <div style={{ fontSize: '11px', color: '#777C75', marginBottom: '10px' }}>
            Readiness progression across practice drives
          </div>
          <LineChart
            width={670}
            height={170}
            data={sortedHistory}
            margin={{ top: 8, right: 16, left: -16, bottom: 0 }}
          >
            <CartesianGrid strokeDasharray="3 3" stroke="#E3EAE0" />
            <XAxis dataKey="attempt" tick={{ fill: '#173D2B', fontSize: 11 }} />
            <YAxis domain={[0, 100]} unit="%" tick={{ fill: '#777C75', fontSize: 11 }} />
            <Tooltip />
            <Line
              type="monotone"
              dataKey="probability"
              stroke="#173D2B"
              strokeWidth={2.5}
              dot={{ r: 4, fill: '#557B45' }}
              isAnimationActive={false}
            />
          </LineChart>
        </div>
      )}

      {/* Footer */}
      <div
        style={{
          borderTop: '1px solid #B9CBAA',
          paddingTop: '12px',
          textAlign: 'center',
          fontSize: '11px',
          fontWeight: 400,
          color: '#777C75',
        }}
      >
        Estimated readiness based on practice performance
      </div>
    </div>
  );
});

export default PrintableReport;
