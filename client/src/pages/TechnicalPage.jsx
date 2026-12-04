import { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { fetchTechnicalQuestions, submitTechnicalRound } from '../services/api';
import { useDrive } from '../context/DriveContext';
import { useToast } from '../context/ToastContext';
import ProgressStepper from '../components/ProgressStepper';
import AssessmentWorkspace from '../components/AssessmentWorkspace';
import { PageLoader } from '../components/Spinner';

export default function TechnicalPage() {
  const navigate = useNavigate();
  const { saveRoundResult, isFullDrive, completedRounds } = useDrive();
  const { showToast } = useToast();

  const [questions, setQuestions] = useState([]);
  const [durationSeconds, setDurationSeconds] = useState(900);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    let active = true;
    const load = async () => {
      try {
        const data = await fetchTechnicalQuestions();
        if (!active) return;
        setQuestions(data.questions || []);
        setDurationSeconds(data.durationSeconds || 900);
      } catch (err) {
        if (!active) return;
        showToast(
          err?.response?.data?.message || 'Failed to load Technical questions.',
          'error'
        );
      } finally {
        if (active) setLoading(false);
      }
    };
    load();
    return () => {
      active = false;
    };
  }, [showToast]);

  const handleSubmit = useCallback(
    async ({ answers, timeTakenSeconds, isAutoSubmit }) => {
      setSubmitting(true);
      try {
        const result = await submitTechnicalRound({ answers, timeTakenSeconds });
        saveRoundResult('technical', result);

        if (isAutoSubmit) {
          showToast(
            `Time ended! Technical Round auto-submitted (${result.score}%).`,
            'warning'
          );
        } else {
          showToast(`Technical Round submitted! Score: ${result.score}%`, 'success');
        }

        if (isFullDrive) {
          navigate('/round/hr', { replace: true });
        } else if (completedRounds.aptitude && completedRounds.hr) {
          navigate('/result', { replace: true });
        } else {
          navigate('/selection', { replace: true });
        }
      } catch (err) {
        showToast(
          err?.response?.data?.message || 'Failed to submit Technical Round.',
          'error'
        );
      } finally {
        setSubmitting(false);
      }
    },
    [
      completedRounds.aptitude,
      completedRounds.hr,
      isFullDrive,
      navigate,
      saveRoundResult,
      showToast,
    ]
  );

  if (loading) {
    return <PageLoader message="Loading Technical Round..." />;
  }

  return (
    <div className="space-y-5">
      <div className="border-b border-[#B9CBAA]/60 pb-4">
        <ProgressStepper currentStep="technical" />
      </div>

      <AssessmentWorkspace
        title="Round 02 — Technical Evaluation"
        subtitle="Core CS MCQs plus 2 short-answer questions across DBMS, Operating Systems, DSA, and OOP."
        questions={questions}
        durationSeconds={durationSeconds}
        submitting={submitting}
        onSubmit={handleSubmit}
        topicTagsSummary={['DBMS', 'Operating Systems', 'DSA', 'OOP']}
      />
    </div>
  );
}
