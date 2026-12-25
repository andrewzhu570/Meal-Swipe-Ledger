import { listSwipes } from '../api';
import { useState } from 'react';


export default function ListSwipes() {
  const [swipes, setSwipes] = useState([]);
  const [isOpen, setIsOpen] = useState(false);

  async function handleToggleClick() {
    if(isOpen) {
        setIsOpen(false);
        return;
    }
    try {
      const result = await listSwipes();
      setSwipes(result);
      setIsOpen(true);
    } catch (error) {
      console.error(error);
    }
  }


  return (
    <>
      <button onClick={handleToggleClick}>{isOpen ? 'Close List' : 'List Swipes'}</button>
        {isOpen && (
          <ul>
            {swipes.map((swipe) => (
              <li key={swipe.id}>
                {swipe.location} - {swipe.is_dining_dollars
                  ? `$${swipe.dining_dollars?.toFixed(2)}`
                  : swipe.is_meal_exchange ? 'Meal Exchange' : 'Meal Swipe'}
              </li>
            ))}
          </ul>
        )}
    </>
  );
}