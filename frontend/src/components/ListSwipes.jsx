import { listSwipes } from '../api';
import { useState } from 'react';


export default function ListSwipes() {
  const [swipes, setSwipes] = useState([]);

  async function handleClick() {
    try {
      const result = await listSwipes();
      setSwipes(result);
    } catch (error) {
      console.error(error);
    }
  }

  return (
    <>
      <button onClick={handleClick}>List Swipes</button>
      <ul>
        {swipes.map((swipe) => (
          <li key={swipe.id}>
            {swipe.location} - {swipe.is_dining_dollars
              ? `$${swipe.dining_dollars?.toFixed(2)}`
              : swipe.is_meal_exchange ? 'Meal Exchange' : 'Meal Swipe'}
          </li>
        ))}
      </ul>
    </>
  );
}