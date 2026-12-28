export class CategoryRepositoryError extends Error {
  readonly code = 'CATEGORY_REPOSITORY_ERROR';
  constructor() {
    super('Unable to retrieve categories');
    this.name = CategoryRepositoryError.name;
  }
}
