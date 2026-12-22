/* eslint-disable */
import * as types from './graphql';
import type { TypedDocumentNode as DocumentNode } from '@graphql-typed-document-node/core';

/**
 * Map of all GraphQL operations in the project.
 *
 * This map has several performance disadvantages:
 * 1. It is not tree-shakeable, so it will include all operations in the project.
 * 2. It is not minifiable, so the string of a GraphQL query will be multiple times inside the bundle.
 * 3. It does not support dead code elimination, so it will add unused operations.
 *
 * Therefore it is highly recommended to use the babel or swc plugin for production.
 * Learn more about it here: https://the-guild.dev/graphql/codegen/plugins/presets/preset-client#reducing-bundle-size
 */
type Documents = {
    "query CompanyDepartments($page: PageInput, $search: String) {\n  companyDepartments(page: $page, search: $search) {\n    nodes {\n      id\n      name\n      code\n      parentDepartmentId\n    }\n    pageInfo {\n      totalCount\n      totalPages\n      currentPage\n      perPage\n      hasNextPage\n      hasPrevPage\n    }\n  }\n}\n\nmutation CreateDepartment($input: CreateDepartmentInput!) {\n  createDepartment(input: $input) {\n    id\n    name\n    code\n    parentDepartmentId\n  }\n}\n\nquery EmployeeDepartmentReferences($page: PageInput, $search: String) {\n  employeeDepartmentReferences(page: $page, search: $search) {\n    nodes {\n      id\n      name\n      code\n      parentDepartmentId\n    }\n    pageInfo {\n      totalCount\n      totalPages\n      currentPage\n      perPage\n      hasNextPage\n      hasPrevPage\n    }\n  }\n}\n\nmutation RenameDepartment($id: ID!, $name: String!) {\n  renameDepartment(id: $id, name: $name) {\n    id\n    name\n    code\n    parentDepartmentId\n  }\n}": typeof types.CompanyDepartmentsDocument,
};
const documents: Documents = {
    "query CompanyDepartments($page: PageInput, $search: String) {\n  companyDepartments(page: $page, search: $search) {\n    nodes {\n      id\n      name\n      code\n      parentDepartmentId\n    }\n    pageInfo {\n      totalCount\n      totalPages\n      currentPage\n      perPage\n      hasNextPage\n      hasPrevPage\n    }\n  }\n}\n\nmutation CreateDepartment($input: CreateDepartmentInput!) {\n  createDepartment(input: $input) {\n    id\n    name\n    code\n    parentDepartmentId\n  }\n}\n\nquery EmployeeDepartmentReferences($page: PageInput, $search: String) {\n  employeeDepartmentReferences(page: $page, search: $search) {\n    nodes {\n      id\n      name\n      code\n      parentDepartmentId\n    }\n    pageInfo {\n      totalCount\n      totalPages\n      currentPage\n      perPage\n      hasNextPage\n      hasPrevPage\n    }\n  }\n}\n\nmutation RenameDepartment($id: ID!, $name: String!) {\n  renameDepartment(id: $id, name: $name) {\n    id\n    name\n    code\n    parentDepartmentId\n  }\n}": types.CompanyDepartmentsDocument,
};

/**
 * The departmentsGraphql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 *
 *
 * @example
 * ```ts
 * const query = departmentsGraphql(`query GetUser($id: ID!) { user(id: $id) { name } }`);
 * ```
 *
 * The query argument is unknown!
 * Please regenerate the types.
 */
export function departmentsGraphql(source: string): unknown;

/**
 * The departmentsGraphql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function departmentsGraphql(source: "query CompanyDepartments($page: PageInput, $search: String) {\n  companyDepartments(page: $page, search: $search) {\n    nodes {\n      id\n      name\n      code\n      parentDepartmentId\n    }\n    pageInfo {\n      totalCount\n      totalPages\n      currentPage\n      perPage\n      hasNextPage\n      hasPrevPage\n    }\n  }\n}\n\nmutation CreateDepartment($input: CreateDepartmentInput!) {\n  createDepartment(input: $input) {\n    id\n    name\n    code\n    parentDepartmentId\n  }\n}\n\nquery EmployeeDepartmentReferences($page: PageInput, $search: String) {\n  employeeDepartmentReferences(page: $page, search: $search) {\n    nodes {\n      id\n      name\n      code\n      parentDepartmentId\n    }\n    pageInfo {\n      totalCount\n      totalPages\n      currentPage\n      perPage\n      hasNextPage\n      hasPrevPage\n    }\n  }\n}\n\nmutation RenameDepartment($id: ID!, $name: String!) {\n  renameDepartment(id: $id, name: $name) {\n    id\n    name\n    code\n    parentDepartmentId\n  }\n}"): (typeof documents)["query CompanyDepartments($page: PageInput, $search: String) {\n  companyDepartments(page: $page, search: $search) {\n    nodes {\n      id\n      name\n      code\n      parentDepartmentId\n    }\n    pageInfo {\n      totalCount\n      totalPages\n      currentPage\n      perPage\n      hasNextPage\n      hasPrevPage\n    }\n  }\n}\n\nmutation CreateDepartment($input: CreateDepartmentInput!) {\n  createDepartment(input: $input) {\n    id\n    name\n    code\n    parentDepartmentId\n  }\n}\n\nquery EmployeeDepartmentReferences($page: PageInput, $search: String) {\n  employeeDepartmentReferences(page: $page, search: $search) {\n    nodes {\n      id\n      name\n      code\n      parentDepartmentId\n    }\n    pageInfo {\n      totalCount\n      totalPages\n      currentPage\n      perPage\n      hasNextPage\n      hasPrevPage\n    }\n  }\n}\n\nmutation RenameDepartment($id: ID!, $name: String!) {\n  renameDepartment(id: $id, name: $name) {\n    id\n    name\n    code\n    parentDepartmentId\n  }\n}"];

export function departmentsGraphql(source: string) {
  return (documents as any)[source] ?? {};
}

export type DocumentType<TDocumentNode extends DocumentNode<any, any>> = TDocumentNode extends DocumentNode<  infer TType,  any>  ? TType  : never;