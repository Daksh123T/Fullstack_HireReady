import { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { fetchAptitudeQuestions, submitAptitudeRound } from '../services/api';
import { useDrive } from '../context/DriveContext';
import { useToast } from '../context/ToastContext';
import ProgressStepper from '../components/ProgressStepper';
import AssessmentWorkspace from '../components/AssessmentWorkspace';
import { PageLoader } from '../components/Spinner';

export default function AptitudePage() {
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
        const data = await fetchAptitudeQuestions();
        if (!active) return;
        setQuestions(data.questions || []);
        setDurationSeconds(data.durationSeconds || 900);
      } catch (err) {
        if (!active) return;
        showToast(
          err?.response?.data?.message || 'Failed to load Aptitude questions.',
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
        const result = await submitAptitudeRound({ answers, timeTakenSeconds });
        saveRoundResult('aptitude', result);

        if (isAutoSubmit) {
          showToast(
            `Time ended! Aptitude Round auto-submitted (${result.score}%).`,
            'warning'
          );
        } else {
          showToast(`Aptitude Round submitted! Score: ${result.score}%`, 'success');
        }

        if (isFullDrive) {
          navigate('/round/technical', { replace: true });
        } else if (completedRounds.technical && completedRounds.hr) {
          navigate('/result', { replace: true });
        } else {
          navigate('/selection', { replace: true });
        }
      } catch (err) {
        showToast(
          err?.response?.data?.message || 'Failed to submit Aptitude Round.',
          'error'
        );
      } finally {
        setSubmitting(false);
      }
    },
    [
      completedRounds.hr,
      completedRounds.technical,
      isFullDrive,
      navigate,
      saveRoundResult,
      showToast,
    ]
  );

  if (loading) {
    return <PageLoader message="Preparing Aptitude Round..." />;
  }

  return (
    <div className="space-y-5">
      <div className="border-b border-[#B9CBAA]/60 pb-4">
        <ProgressStepper currentStep="aptitude" />
      </div>

      <AssessmentWorkspace
        title="Round 01 — Aptitude Screening"
        subtitle="Timed MCQs covering Quantitative Aptitude, Logical Reasoning, and Verbal Ability."
        questions={questions}
        durationSeconds={durationSeconds}
        submitting={submitting}
        onSubmit={handleSubmit}
        topicTagsSummary={['Quantitative Aptitude', 'Logical Reasoning', 'Verbal Ability']}
      />
    </div>
  );
}
