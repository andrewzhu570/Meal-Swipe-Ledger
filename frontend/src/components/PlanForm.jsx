import { createPlan } from '../api';
import { useState } from 'react';

const UVA_MEAL_PLANS = {
  'Block 160': { semester_cap: 160, dining_dollars: 300 },
  'Block 120': { semester_cap: 120, dining_dollars: 300 },
  'Block 80': { semester_cap: 80, dining_dollars: 300 },
  'Block 50': { semester_cap: 50, dining_dollars: 300 },
};

export default function PlanForm({ onCreated }) {
  const [semester_cap, setSemesterCap] = useState('');
  const [dining_dollars, setDiningDollars] = useState('');
  const [name, setName] = useState('');
  const [semester_start, setSemesterStart] = useState('');
  const [isSet, setIsSet] = useState(false);

  async function handlePlanSelect(e) {
    const selectedName = e.target.value;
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
      return;
    }
    try {
      await createPlan({
        semester_cap,
        dining_dollars,
        name,
        semester_start
      });
      setIsSet(true);
      
      onCreated();
    } catch (error) {
      console.error(error);
    }
  }

  return (
    <form onSubmit={handleSubmit}>
      {!isSet && (
        <>
          <select value={name} onChange={handlePlanSelect} required>
            <option value="">Select a meal plan...</option>
            {Object.keys(UVA_MEAL_PLANS).map((planName) => (
              <option key={planName} value={planName}>
                {planName}
              </option>
            ))}
          </select>

          <input
            type="date"
            value={semester_start}
            onChange={(e) => setSemesterStart(e.target.value)}
            placeholder="Semester Start"
            required
          />
        </>
      )}
      <button type="submit">
        {isSet ? 'Choose New Plan' : 'Create Plan'}
      </button>
    </form>
  );
}