import { UUID } from '../../../shared/domain/vo/primitives.vo';

export class CategoryEntity {
  constructor(
    readonly id: UUID,
    readonly name: string,
    readonly code: string,
  ) {
    if (!name.trim()) throw new Error('Category name is required');
    if (!code.trim()) throw new Error('Category code is required');
  }

  toPrimitives() {
    return { id: this.id.value, name: this.name, code: this.code };
  }
}
