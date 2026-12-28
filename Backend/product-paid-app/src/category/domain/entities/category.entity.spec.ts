import { UUID } from '../../../shared/domain/vo/primitives.vo';
import { CategoryEntity } from './category.entity';

const id = new UUID('4d9b534a-cf12-40b7-8c17-22e82753a4ac');

describe('CategoryEntity', () => {
  it('serializes to primitives', () => {
    expect(new CategoryEntity(id, 'Clothing', 'COD-01').toPrimitives()).toEqual({
      id: id.value,
      name: 'Clothing',
      code: 'COD-01',
    });
  });

  it('requires a name and a code', () => {
    expect(() => new CategoryEntity(id, ' ', 'COD-01')).toThrow('Category name is required');
    expect(() => new CategoryEntity(id, 'Clothing', '')).toThrow('Category code is required');
  });
});
