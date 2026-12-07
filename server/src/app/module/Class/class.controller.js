import { catchAsync } from '../../shared/catchAsync.js';
import { sendResponse } from '../../shared/sendResponse.js';
import { ClassService } from './class.service.js';

<<<<<<< HEAD
const createClass = catchAsync(async (req, res) => {
  const gymClass = await ClassService.createClass(req.body);
  sendResponse(res, {
    statusCode: 201,
    message: 'Class created successfully',
    data: gymClass,
  });
});

=======
>>>>>>> fbfa6343643080e92ce499311133fd963e2000d3
const getAllClasses = catchAsync(async (req, res) => {
  const classes = await ClassService.getAllClasses();
  sendResponse(res, {
    statusCode: 200,
    message: 'Classes retrieved successfully',
    data: classes,
  });
});

const getClassById = catchAsync(async (req, res) => {
<<<<<<< HEAD
  const gymClass = await ClassService.getClassById(req.params.id);
=======
  const gymClass = await ClassService.getClassById(req.params.classId);
>>>>>>> fbfa6343643080e92ce499311133fd963e2000d3
  sendResponse(res, {
    statusCode: 200,
    message: 'Class retrieved successfully',
    data: gymClass,
  });
});

<<<<<<< HEAD
const updateClass = catchAsync(async (req, res) => {
  const gymClass = await ClassService.updateClass(req.params.id, req.body);
  sendResponse(res, {
    statusCode: 200,
    message: 'Class updated successfully',
    data: gymClass,
  });
});

const deleteClass = catchAsync(async (req, res) => {
  const gymClass = await ClassService.deleteClass(req.params.id);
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
=======
export const ClassController = {
  getAllClasses,
  getClassById,
>>>>>>> fbfa6343643080e92ce499311133fd963e2000d3
};
