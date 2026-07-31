function parsePagination(query) {
  const page = Math.max(Number(query.page || 1), 1);
  const pageSize = Math.min(Math.max(Number(query.pageSize || 10), 1), 100);

  return {
    page,
    pageSize,
    skip: (page - 1) * pageSize
  };
}

function buildPagination(page, pageSize, totalItems) {
  return {
    page,
    pageSize,
    totalItems,
    totalPages: Math.max(Math.ceil(totalItems / pageSize), 1)
  };
}

module.exports = {
  parsePagination,
  buildPagination
};

