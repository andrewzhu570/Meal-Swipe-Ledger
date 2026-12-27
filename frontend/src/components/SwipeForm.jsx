import { createSwipe } from '../api';
import { useEffect, useRef, useState } from 'react';

const LOCATIONS = [
  'O-Hill Dining Hall',
  'Newcomb Dining Hall',
  'Runk Dining Hall',
  "Jamal's Chicken",
  "The Halal Shack",
  "Twisted Tortilla",
  'Chick-Fil-A',
  'Subway',
  'Bento Sushi',
  'Starbucks', 
  "Einsteins",
  "Greenberry's",
  "Daily Dose",
  "Rookie's Cafe",
  "Saxby's",
  "1819 Supply at Crossroads",
  "Rising Roll",
  "Sidley Austin Cafe",
  "Grit Coffee Roasting Co.",
  "Food Trucks",
  "West Range",
  "1819 Supply at Newcomb", 
  "The Den",
  "Gaston's Market",
  "Whisk",
  "Bodega", 
  "Launch", 
  "1819 Supply at Runk",
  "Commerce Cafe",
  "Blenz Bowls",
  "Damor Chai Cafe",
  "Beacon Outpost",
  "Sombrero's at Fine Arts",
];
export default function SwipeForm({ onCreated }) {
  const [location, setLocation] = useState('');
  const [isMealExchange, setIsMealExchange] = useState(false);
  const [isDiningDollars, setIsDiningDollars] = useState(false);
  const [diningDollars, setDiningDollars] = useState('');
  const [locationSearch, setLocationSearch] = useState('');
  const [isLocationMenuOpen, setIsLocationMenuOpen] = useState(false);
  const locationMenuRef = useRef(null);

  useEffect(() => {
    function handleOutsideClick(event) {
      if (!locationMenuRef.current?.contains(event.target)) {
        setIsLocationMenuOpen(false);
      }
    }

    document.addEventListener('pointerdown', handleOutsideClick);
    return () => document.removeEventListener('pointerdown', handleOutsideClick);
  }, []);

  const filteredLocations = LOCATIONS.filter((place) =>
    place.toLowerCase().includes(locationSearch.toLowerCase())
  );

  function handleLocationSelect(place) {
    setLocation(place);
    setLocationSearch(place);
    setIsLocationMenuOpen(false);
  }

  async function handleSubmit(e) {
    e.preventDefault();
    if (!location || (isDiningDollars && diningDollars === '')) return;
    try {
      await createSwipe({
        location,
        is_meal_exchange: isMealExchange,
        is_dining_dollars: isDiningDollars,
        dining_dollars: isDiningDollars ? Number(diningDollars) : null,
      });
      setLocation('');
      setLocationSearch('');
      setIsLocationMenuOpen(false);
      setIsMealExchange(false);
      setIsDiningDollars(false);
      setDiningDollars('');
      onCreated();
    } catch (error) {
      console.error(error);
    }
  }

  return (
    <form onSubmit={handleSubmit}>
      <div className="location-combobox" ref={locationMenuRef}>
        <input
          type="text"
          role="combobox"
          aria-label="Location"
          aria-expanded={isLocationMenuOpen}
          aria-controls="location-options"
          value={locationSearch}
          onChange={(e) => {
            setLocationSearch(e.target.value);
            setLocation('');
            setIsLocationMenuOpen(true);
          }}
          onFocus={() => setIsLocationMenuOpen(true)}
          placeholder="Search for a location..."
          required
        />
        {isLocationMenuOpen && (
          <div
            id="location-options"
            className="location-options"
            role="listbox"
            aria-label="Locations"
          >
            {filteredLocations.length > 0 ? filteredLocations.map((place) => (
              <button
                type="button"
                role="option"
                aria-selected={location === place}
                className="location-option"
                key={place}
                onClick={() => handleLocationSelect(place)}
              >
                {place}
              </button>
            )) : (
              <p className="location-empty">No matching locations</p>
            )}
          </div>
        )}
      </div>
      <div className="swipe-options">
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
      </div>
      {isDiningDollars && (
        <input
          type="number"
          value={diningDollars}
          onChange={(e) => setDiningDollars(e.target.value)}
          placeholder="Dining Dollars"
          min="0"
          step="0.01"
          required
        />
      )}
      <div className="swipe-submit">
        <button type="submit">Create Swipe</button>
      </div>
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