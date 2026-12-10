import { catchAsync } from '../../shared/catchAsync.js';
import { sendResponse } from '../../shared/sendResponse.js';
import { ClassService } from './class.service.js';

const createClass = catchAsync(async (req, res) => {
  const gymClass = await ClassService.createClass(req.body);
  sendResponse(res, {
    statusCode: 201,
    message: 'Class created successfully',
    data: gymClass,
  });
});

const getAllClasses = catchAsync(async (req, res) => {
  const classes = await ClassService.getAllClasses();
  sendResponse(res, {
    statusCode: 200,
    message: 'Classes retrieved successfully',
    data: classes,
  });
});

const getClassById = catchAsync(async (req, res) => {
  const gymClass = await ClassService.getClassById(req.params.id || req.params.classId);
  const gymClass = await ClassService.getClassById(req.params.classId || req.params.id);
  sendResponse(res, {
    statusCode: 200,
    message: 'Class retrieved successfully',
    data: gymClass,
  });
});

const updateClass = catchAsync(async (req, res) => {
  const gymClass = await ClassService.updateClass(req.params.id || req.params.classId, req.body);
  sendResponse(res, {
    statusCode: 200,
    message: 'Class updated successfully',
    data: gymClass,
  });
});

const deleteClass = catchAsync(async (req, res) => {
  const gymClass = await ClassService.deleteClass(req.params.id || req.params.classId);
  sendResponse(res, {
    statusCode: 200,
    message: 'Class deleted successfully',
    data: gymClass,
  });
});

export const ClassController = {
  createClass,
  getAllClasses,
  getClassById,
  updateClass,
  deleteClass,
};
