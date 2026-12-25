import { useState, useEffect} from 'react'
import { getSummary } from './api';
import './App.css'

export default function App() {
  const [summary, setSummary] = useState(null);
  useEffect(() => {
    getSummary().then(setSummary).catch(console.error);
  }, []);
  return (
    <>
      <main>
        <h1>Meal Swipe &amp; Dining Ledger</h1>
        <p>Frontend wired up — ready for api.js and components.</p>
      </main>
      <pre>{JSON.stringify(summary.dining_dollars, null, 2)}</pre>
    </>
    
  );
}
