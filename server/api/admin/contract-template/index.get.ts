export default defineAdminHandler(async event => ({
  ...await readContractTemplate(event),
  defaultText: defaultContractTemplate,
}))
