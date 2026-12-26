import { useState, useEffect} from 'react'
import { getSummary } from './api';
import './App.css'
import SummaryBar from './components/SummaryBar.jsx'
import SwipeForm from './components/SwipeForm.jsx'
import PlanForm from './components/PlanForm.jsx'
import ListSwipes from './components/ListSwipes.jsx'
import DepositDining from './components/DepositDining.jsx'


export default function App() {
  const [summary, setSummary] = useState(null);
  useEffect(() => {
    refreshSummary();
  }, []);

  async function refreshSummary() {
    try {
      const result = await getSummary();
      setSummary(result);
    } catch (error) {
      console.error(error);
    }
  }
  return (
    <>
      <main>
        <h1>Meal Swipe &amp; Dining Ledger</h1>
        {summary ? <SummaryBar summary={summary} /> : <p>Loading...</p>}
        <SwipeForm onCreated={refreshSummary} />
        <PlanForm onCreated={refreshSummary} />
        <ListSwipes onUpdated={refreshSummary} />
        <DepositDining onCreated={refreshSummary} />
      </main>
      
    </>
    
  );
}



