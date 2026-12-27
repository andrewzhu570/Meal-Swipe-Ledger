export default function SummaryBar({ summary }) {
  return (
    <section aria-label="Summary" style={{
      background: '#232d4b',
      borderTop: '4px solid #e57200',
      borderRadius: '6px',
      color: '#fff',
      padding: '16px',
      width: '100%',
      boxSizing: 'border-box',
    }}>
      <h2 style={{ color: '#fff', marginTop: 0 }}>Summary</h2>
      <div style={{
        display: 'grid',
        gridTemplateColumns: '1fr',
        gap: '14px',
        textAlign: 'left',
      }}>
        <div>
          <div style={{ color: '#f6a64a', fontSize: '14px' }}>Plan</div>
          <strong>{summary.name}</strong>
        </div>
        <div>
          <div style={{ color: '#f6a64a', fontSize: '14px' }}>Swipes Remaining</div>
          <strong>{summary.swipes_remaining}</strong>
        </div>
        <div>
          <div style={{ color: '#f6a64a', fontSize: '14px' }}>Dining Dollars Left</div>
          <strong>${summary.dining_dollars_left}</strong>
        </div>
        <div>
          <div style={{ color: '#f6a64a', fontSize: '14px' }}>Weekly Average</div>
          <strong>{summary.weekly_avg ?? '-'}</strong>
        </div>
         <div>
          <div style={{ color: '#f6a64a', fontSize: '14px' }}>Swipes Per Week Left</div>
          <strong>{summary.swipes_per_week_left ?? '-'}</strong>
        </div>
      </div>
    </section>
  );
}

/**class SummaryResponse(BaseModel):
    semester_cap: int = Field(ge=0)
    swipes_used: int = Field(ge=0)
    dining_dollars: float = Field(ge=0.0)
    dining_dollars_used: float = Field(ge=0.0)
    by_location: dict[str, int] = Field(default_factory=dict)
    meal_exchanges_count: int = Field(ge=0)
    elapsed_weeks: int = Field(ge=0)
    name: str | None = None


    @computed_field
    @property
    def weekly_avg(self) -> float:
        return round(self.swipes_used / self.elapsed_weeks, 2) if self.elapsed_weeks > 0 else 0.0

    @computed_field
    @property
    def swipes_remaining(self) -> int:
        return max(self.semester_cap - self.swipes_used, 0)

    @computed_field
    @property
    def dining_dollars_left(self) -> float:
        return round(max(self.dining_dollars - self.dining_dollars_used, 0.0), 2)
*/