export default function SummaryBar({ summary }  ) {
    return (
        <section aria-label="Summary">
            <h2>Summary</h2>
            <div>
                <strong>Plan: </strong>{summary.name}
            </div>
            <div>
                <strong>Swipes Remaining: </strong>{summary.swipes_remaining}
            </div>
            <div>
                <strong>Dining Dollars Left: </strong>${summary.dining_dollars_left}
            </div>
            <div>
                <strong>Weekly Average: </strong>{summary.weekly_avg ?? "-"}
            </div>
        </section>
    )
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