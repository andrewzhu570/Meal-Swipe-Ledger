import { useState, useEffect} from 'react'
import { getSummary, getSwipes } from './api';
import './App.css'
import SummaryBar from './components/SummaryBar.jsx'
import SwipeForm from './components/SwipeForm.jsx'
import PlanForm from './components/PlanForm.jsx'
import ListSwipes from './components/ListSwipes.jsx'
import DepositDining from './components/DepositDining.jsx'
import Charts from './components/Charts.jsx'


export default function App() {
  const [summary, setSummary] = useState(null);
  const [swipes, setSwipes] = useState([]);
  const [isAnalyticsOpen, setIsAnalyticsOpen] = useState(false);
  useEffect(() => {
    refreshSummary();
  }, []);

  async function refreshSummary() {
    try {
      const [summaryResult, swipeResult] = await Promise.all([
        getSummary(),
        getSwipes(),
      ]);
      setSummary(summaryResult);
      setSwipes(swipeResult);
    } catch (error) {
      console.error(error);
    }
  }
  return (
    <>
      <main>
        <h1>Meal Swipe &amp; Dining Ledger</h1>
        <div className="app-layout">
          <aside className="summary-sidebar">
            {summary ? <SummaryBar summary={summary} /> : <p>Loading...</p>}
          </aside>
          <section className="main-content">
            <SwipeForm onCreated={refreshSummary} />
            <PlanForm onCreated={refreshSummary} />
            <ListSwipes onUpdated={refreshSummary} />
            <DepositDining onCreated={refreshSummary} />
            <button
              type="button"
              onClick={() => setIsAnalyticsOpen((isOpen) => !isOpen)}
            >
              {isAnalyticsOpen ? 'Close Analytics' : 'Analytics'}
            </button>
            {isAnalyticsOpen && <Charts swipes={swipes} />}
          </section>
        </div>
      </main>
      
    </>
    
  );
}



