
// import {
//   getPublicPageSections,
//   listPageSections,
//   addPageSection,
//   updatePageSection,
//   setPageSectionOrder,
//   deletePageSection,
// } from "../services/pageSectionService.js";

// // Public: get active sections for a page.
// export async function getPublicSections(req, res, next) {
//   try {
//     const sections = await getPublicPageSections("about");
//     res.json(sections);
//   } catch (error) {
//     next(error);
//   }
// }

// // Admin: get all sections, including inactive ones.
// export async function getAdminSections(req, res, next) {
//   try {
//     const sections = await listPageSections("about");
//     res.json(sections);
//   } catch (error) {
//     next(error);
//   }
// }

// // Admin: create a section.
// export async function createSection(req, res, next) {
//   try {
//     const { sectionType, title, body, items } = req.body;

//     const allowedTypes = ["achievements", "team", "text", "gallery"];

//     if (!allowedTypes.includes(sectionType)) {
//       return res.status(400).json({ message: "Invalid section type." });
//     }

//     const id = await addPageSection({
//       page: "about",
//       sectionType,
//       title,
//       body,
//       items,
//     });

//     res.status(201).json({
//       message: "Section created successfully.",
//       id,
//     });
//   } catch (error) {
//     next(error);
//   }
// }

// // Admin: update a section.
// export async function editSection(req, res, next) {
//   try {
//     const { sectionType, title, body, items, isActive } = req.body;

//     if (
//       sectionType !== undefined &&
//       !["achievements", "team", "text", "gallery"].includes(sectionType)
//     ) {
//       return res.status(400).json({ message: "Invalid section type." });
//     }

//     if (
//       isActive !== undefined &&
//       typeof isActive !== "boolean"
//     ) {
//       return res.status(400).json({ message: "isActive must be true or false." });
//     }

//     const updated = await updatePageSection(Number(req.params.id), {
//       sectionType,
//       title,
//       body,
//       items,
//       isActive,
//     });

//     if (!updated) {
//       return res.status(404).json({ message: "Section not found." });
//     }

//     res.json({ message: "Section updated successfully." });
//   } catch (error) {
//     next(error);
//   }
// }

// // Admin: change section display order.
// export async function reorderSections(req, res, next) {
//   try {
//     const { orderedIds } = req.body;

//     if (
//       !Array.isArray(orderedIds) ||
//       orderedIds.some((id) => !Number.isInteger(Number(id)) || Number(id) <= 0)
//     ) {
//       return res.status(400).json({ message: "orderedIds must be an array of valid IDs." });
//     }

//     await setPageSectionOrder(orderedIds.map(Number));

//     res.json({ message: "Section order updated successfully." });
//   } catch (error) {
//     next(error);
//   }
// }

// // Admin: delete a section.
// export async function removeSection(req, res, next) {
//   try {
//     const deleted = await deletePageSection(Number(req.params.id));

//     if (!deleted) {
//       return res.status(404).json({ message: "Section not found." });
//     }

//     res.json({ message: "Section deleted successfully.", section: deleted });
//   } catch (error) {
//     next(error);
//   }
// }
