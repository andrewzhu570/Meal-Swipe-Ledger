import { createPlan } from '../api';
import { useState } from 'react';

const UVA_MEAL_PLANS = {
  'Block 160': { semester_cap: 160, dining_dollars: 300 },
  'Block 100': { semester_cap: 100, dining_dollars: 300 },
  'Block 50': { semester_cap: 50, dining_dollars: 300 },
};

export default function PlanForm({ onCreated }) {
  const [semester_cap, setSemesterCap] = useState('');
  const [dining_dollars, setDiningDollars] = useState('');
  const [name, setName] = useState('');
  const [semester_start, setSemesterStart] = useState('');
  const [semester_end, setSemesterEnd] = useState('');
  const [isSet, setIsSet] = useState(false);
  const [isChangingPlan, setIsChangingPlan] = useState(false);
  const [isPlanMenuOpen, setIsPlanMenuOpen] = useState(false);

  function handlePlanSelect(selectedName) {
    setName(selectedName);
    const preset = UVA_MEAL_PLANS[selectedName];
    if(preset) {
      setSemesterCap(preset.semester_cap);
      setDiningDollars(preset.dining_dollars);
    } else {
      setSemesterCap('');
      setDiningDollars(null);
    }
  }

  async function handleSubmit(e) {
    e.preventDefault();
    if(isSet) {
      setIsSet(false);
      setIsChangingPlan(true);
      return;
    }
    if (!name) {
      return;
    }
    if (!window.confirm('Saving a plan deletes all logged swipes. Continue?')) {
      setIsPlanMenuOpen(false);
      if (isChangingPlan) {
        setIsSet(true);
        setIsChangingPlan(false);
      }
      return;
    }
    try {
      await createPlan({
        semester_cap,
        dining_dollars,
        name,
        semester_start,
        semester_end
      });
      setIsSet(true);
      setIsChangingPlan(false);
      
      onCreated();
    } catch (error) {
      console.error(error);
    }
  }

  return (
    <form className="plan-form" onSubmit={handleSubmit}>
      {!isSet && (
        <>
          <div className="plan-select-label">
            <span>Meal plan</span>
            <div className="custom-plan-menu">
              <button
                type="button"
                className="plan-menu-trigger"
                aria-haspopup="listbox"
                aria-expanded={isPlanMenuOpen}
                onClick={() => setIsPlanMenuOpen((isOpen) => !isOpen)}
              >
                {name || 'Select a meal plan...'}
                <span aria-hidden="true">&#9662;</span>
              </button>
              {isPlanMenuOpen && (
                <div className="plan-menu-options" role="listbox" aria-label="Meal plans">
                  {Object.keys(UVA_MEAL_PLANS).map((planName) => (
                    <button
                      type="button"
                      role="option"
                      aria-selected={name === planName}
                      className="plan-menu-option"
                      key={planName}
                      onClick={() => {
                        handlePlanSelect(planName);
                        setIsPlanMenuOpen(false);
                      }}
                    >
                      {planName}
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>

          <label className="semester-date-label">
            <span>Semester start</span>
            <input
            type="date"
            value={semester_start}
            onChange={(e) => setSemesterStart(e.target.value)}
            placeholder="Semester Start"
            required
          />
          </label>
          <label className="semester-date-label">
            <span>Semester End</span>
            <input
            type="date"
            value={semester_end}
            onChange={(e) => setSemesterEnd(e.target.value)}
            placeholder="Semester End"
            required
          />
          </label>

        </>
      )}
      <button type="submit">
        {isSet ? 'Choose New Plan' : 'Create Plan'}
      </button>
    </form>
  );
}