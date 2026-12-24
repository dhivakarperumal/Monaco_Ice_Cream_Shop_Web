import {
  approveBranch,
  createBranch,
  deleteBranch,
  getBranch,
  listBranches,
  rejectBranch,
  updateBranch,
  updateBranchStatus,
} from "../modules/branchService.js";

function readBranchId(request) {
  const id = Number(request.params.id);
  if (!Number.isSafeInteger(id) || id < 1) {
    throw Object.assign(new Error("Branch ID is invalid."), { statusCode: 400 });
  }
  return id;
}

function readAuditUserId(request) {
  const userId = typeof request.user?.user_id === "string" ? request.user.user_id.trim() : "";
  if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(userId)) {
    throw Object.assign(new Error("Authenticated user UUID is invalid."), { statusCode: 401 });
  }
  return userId;
}

export function validateBranchId(request, _response, next) {
  try {
    request.branchId = readBranchId(request);
    return next();
  } catch (error) {
    return next(error);
  }
}

export async function listBranchController(request, response, next) {
  try {
    const result = await listBranches(request.query);
    response.json(result);
  } catch (error) {
    next(error);
  }
}

export async function getBranchController(request, response, next) {
  try {
    const shop = await getBranch(request.branchId ?? readBranchId(request));
    if (!shop) return response.status(404).json({ message: "Branch not found." });
    return response.json({ shop });
  } catch (error) {
    return next(error);
  }
}

export async function createBranchController(request, response, next) {
  try {
    const shop = await createBranch(request.branchPayload, request.file, request.user);
    return response.status(201).json({ message: "Ice cream branch created successfully.", shop });
  } catch (error) {
    return next(error);
  }
}

export async function updateBranchController(request, response, next) {
  try {
    const shop = await updateBranch(request.branchId ?? readBranchId(request), request.branchPayload, request.file, readAuditUserId(request));
    return response.json({ message: "Ice cream branch updated successfully.", shop });
  } catch (error) {
    return next(error);
  }
}

export async function updateBranchStatusController(request, response, next) {
  try {
    const shop = await updateBranchStatus(request.branchId ?? readBranchId(request), request.body.status, readAuditUserId(request));
    return response.json({ message: "Branch status updated.", shop });
  } catch (error) {
    return next(error);
  }
}

export async function approveBranchController(request, response, next) {
  try {
    const shop = await approveBranch(request.branchId ?? readBranchId(request), readAuditUserId(request));
    return response.json({ message: "Branch approved successfully.", shop });
  } catch (error) {
    return next(error);
  }
}

export async function rejectBranchController(request, response, next) {
  try {
    const shop = await rejectBranch(request.branchId ?? readBranchId(request), readAuditUserId(request));
    return response.json({ message: "Branch rejected successfully.", shop });
  } catch (error) {
    return next(error);
  }
}

export async function deleteBranchController(request, response, next) {
  try {
    await deleteBranch(request.branchId ?? readBranchId(request), readAuditUserId(request));
    return response.json({ message: "Branch deleted successfully." });
  } catch (error) {
    return next(error);
  }
}
