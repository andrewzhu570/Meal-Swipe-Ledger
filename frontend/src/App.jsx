import { useState, useEffect} from 'react'
import { getSummary } from './api';
import './App.css'
import SummaryBar from './components/SummaryBar.jsx'

export default function App() {
  const [summary, setSummary] = useState(null);
  useEffect(() => {
    getSummary().then(setSummary).catch(console.error);
  }, []);
  return (
    <>
      <main>
        <h1>Meal Swipe &amp; Dining Ledger</h1>
      </main>
      {summary ? <SummaryBar summary={summary} /> : <p>Loading...</p>}
    </>
    
  );
}
