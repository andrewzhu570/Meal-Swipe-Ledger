import { listSwipes, patchSwipe, deleteSwipe} from '../api';
import { useState } from 'react';


export default function ListSwipes({ onUpdated }) {
  const [swipes, setSwipes] = useState([]);
  const [isOpen, setIsOpen] = useState(false);

  const [editingId, setEditingId] = useState(null);
  const [editLocation, setEditLocation] = useState('');
  const [editDiningDollars, setEditDiningDollars] = useState('');
  const [editIsMealExchange, setEditIsMealExchange] = useState(false);
  const [editIsDiningDollars, setEditIsDiningDollars] = useState(false);

  async function handleEditClick(swipe) {
    setEditingId(swipe.id);
    setEditLocation(swipe.location);
    setEditDiningDollars(swipe.dining_dollars ?? '');
    setEditIsMealExchange(swipe.is_meal_exchange);
    setEditIsDiningDollars(swipe.is_dining_dollars);
  }

  async function handleSaveClick(swipeId) {
    if (editIsDiningDollars && editDiningDollars === '') {
      return;
    }

    try {
      const updated = await patchSwipe(swipeId, {
        location: editLocation,
        is_meal_exchange: editIsMealExchange,
        is_dining_dollars: editIsDiningDollars,
        dining_dollars: editIsDiningDollars
          ? parseFloat(editDiningDollars)
          : null,
      });

      setSwipes((current) =>
        current.map((swipe) => swipe.id === swipeId ? updated : swipe)
      );
      setEditingId(null);
      onUpdated?.();
    } catch (error) {
      console.error(error);
    }
  }

  async function handleDeleteClick(swipeId) {
    try {
        await deleteSwipe(swipeId)
        setSwipes((current) => current.filter((swipe) => swipe.id !== swipeId));
        onUpdated?.();
    } catch (error) {
      console.error(error);
    }
  }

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


  function formatTimestamp(timestamp) {
    return new Intl.DateTimeFormat('en-US', {
      dateStyle: 'medium',
      timeStyle: 'short',
    }).format(new Date(timestamp));
  }


  return (
    <>
      <button onClick={handleToggleClick}>{isOpen ? 'Close List' : 'List Transactions'}</button>
        {isOpen && (
          <ul>
            {swipes.map((swipe) => (
              <li key={swipe.id}>
                {editingId === swipe.id ? (
                  <>
                    <input
                      value={editLocation}
                      onChange={(e) => setEditLocation(e.target.value)}
                      placeholder="Location"
                    />
                    <label>
                      <input
                        type="checkbox"
                        checked={editIsMealExchange}
                        onChange={(e) => {
                          setEditIsMealExchange(e.target.checked);
                          if (e.target.checked) setEditIsDiningDollars(false);
                        }}
                      />
                      Meal Exchange
                    </label>
                    <label>
                      <input
                        type="checkbox"
                        checked={editIsDiningDollars}
                        onChange={(e) => {
                          setEditIsDiningDollars(e.target.checked);
                          if (e.target.checked) setEditIsMealExchange(false);
                        }}
                      />
                      Dining Dollars
                    </label>
                    {editIsDiningDollars && (
                      <input
                        type="number"
                        value={editDiningDollars}
                        onChange={(e) => setEditDiningDollars(e.target.value)}
                        placeholder="Dining Dollars"
                        min="0"
                        step="0.01"
                        required
                      />
                    )}
                    <button type="button" onClick={() => handleSaveClick(swipe.id)}>Save</button>
                    <button type="button" onClick={() => setEditingId(null)}>Cancel</button>
                  </>
                ) : (
                  <>
                    <span>
                      {formatTimestamp(swipe.timestamp)} -{' '}
                      {swipe.location} - {swipe.is_dining_dollars
                        ? `$${swipe.dining_dollars?.toFixed(2)}`
                        : swipe.is_meal_exchange ? 'Meal Exchange' : 'Meal Swipe'}
                    </span>
                    <span style={{ marginLeft: '12px' }}>
                      <button type="button" onClick={() => handleEditClick(swipe)}>Edit</button>{' '}
                      <button type="button" onClick={() => handleDeleteClick(swipe.id)}>Delete</button>
                    </span>
                  </>
                )}
              </li>
            ))}
          </ul>
        )}
    </>
  );
}