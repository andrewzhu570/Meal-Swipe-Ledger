import { createSwipe } from '../api';
import { useState } from 'react';

export default function SwipeForm({ onCreated }) {
  const [location, setLocation] = useState('');
  const [isMealExchange, setIsMealExchange] = useState(false);
  const [isDiningDollars, setIsDiningDollars] = useState(false);
  const [diningDollars, setDiningDollars] = useState(null);

  async function handleSubmit(e) {
    e.preventDefault();
    try {
      await createSwipe({
        location,
        is_meal_exchange: isMealExchange,
        is_dining_dollars: isDiningDollars,
        dining_dollars: diningDollars,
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
        value={location}
        onChange={(e) => setLocation(e.target.value)}
        placeholder="Location"
      />
      <label>
        <input
          type="checkbox"
          checked={isMealExchange}
          onChange={(e) => {
            setIsMealExchange(e.target.checked);
            if (e.target.checked) setIsDiningDollars(false);
          }}
        />
        Meal Exchange
      </label>
      <label>
        <input
          type="checkbox"
          checked={isDiningDollars}
          onChange={(e) => {
            setIsDiningDollars(e.target.checked);
            if (e.target.checked) setIsMealExchange(false);
          }}
        />
        Dining Dollars
      </label>
      {isDiningDollars && (
        <input
          type="number"
          value={diningDollars}
          onChange={(e) => setDiningDollars(parseFloat(e.target.value))}
          placeholder="Dining Dollars"
        />
      )}
      <button type="submit">Create Swipe</button>
    </form>
  );
}

/**
 * class SwipeCreate(BaseModel):
    location: str
    is_meal_exchange: bool
    is_dining_dollars: bool
    dining_dollars: float | None = Field(None, ge=0.0)

    @model_validator(mode="after")
    def check_amount(self):
        if self.is_dining_dollars and self.dining_dollars is None:
            raise ValueError("dining_dollars is required for a dining dollar purchase")
        return self
 */