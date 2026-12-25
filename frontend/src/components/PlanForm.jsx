import { createPlan } from '../api';
import { useState } from 'react';

export default function PlanForm({ onCreated }) {
  const [semester_cap, setSemesterCap] = useState('');
  const [dining_dollars, setDiningDollars] = useState('');
  const [name, setName] = useState('');
  const [semester_start, setSemesterStart] = useState('');

  async function handleSubmit(e) {
    e.preventDefault();
    try {
      await createPlan({
        semester_cap,
        dining_dollars,
        name,
        semester_start
      });
      onCreated();
    } catch (error) {
      console.error(error);
    }
  }

  return (
    <form onSubmit={handleSubmit}>
      <input
        type="text"
        value={name}
        onChange={(e) => setName(e.target.value)}
        placeholder="Plan Name"
      />
      <input
        type="number"
        value={semester_cap}
        onChange={(e) => setSemesterCap(e.target.value)}
        placeholder="Semester Cap"
      />
      <input
        type="number"
        value={dining_dollars}
        onChange={(e) => setDiningDollars(e.target.value)}
        placeholder="Dining Dollars"
      />
      <input
        type="date"
        value={semester_start}
        onChange={(e) => setSemesterStart(e.target.value)}
        placeholder="Semester Start"
      />
      <button type="submit">Create Plan</button>
    </form>
  );
}