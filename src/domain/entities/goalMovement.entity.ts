/**
 * How a movement of a goal came to be: what it had when it was created, what
 * the user put in or took out, or what was left when it stopped following an
 * account.
 */
export type goalMovementKind = 'opening' | 'manual' | 'adjustment'

/** Money that went into a goal, or out of it. */
export class GoalMovement {
  constructor (
    public readonly id: number,
    public idGoal: number,
    /** Negative when it is a withdrawal */
    public amount: number,
    /** Why; a withdrawal always says it */
    public note: string,
    public kind: goalMovementKind,
    public movementDate: Date,
    public createdAt: Date
  ) {}
}
