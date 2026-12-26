import { diningDeposit } from '../api';
import { useState } from 'react';

export default function DepositDining({ onCreated }) {
  const [amount, setAmount] = useState('');

  async function handleSubmit(e) {
    e.preventDefault();
    try {
      await diningDeposit({ amount: parseFloat(amount) });
      setAmount('');
      onCreated();
    } catch (error) {
      console.error(error);
    }
  }

  return (
    <form onSubmit={handleSubmit}>
      <input
        type="number"
        value={amount}
        onChange={(e) => setAmount(e.target.value)}
        placeholder="Enter amount"
        min="0"
        step="0.01"
        required
      />
      <button type="submit">Deposit Dining Dollars</button>
    </form>
  );
}