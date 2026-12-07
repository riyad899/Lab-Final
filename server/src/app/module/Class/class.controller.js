import { catchAsync } from '../../shared/catchAsync.js';
import { sendResponse } from '../../shared/sendResponse.js';
import { ClassService } from './class.service.js';

const getAllClasses = catchAsync(async (req, res) => {
  const classes = await ClassService.getAllClasses();
  sendResponse(res, {
    statusCode: 200,
    message: 'Classes retrieved successfully',
    data: classes,
  });
});

const getClassById = catchAsync(async (req, res) => {
  const gymClass = await ClassService.getClassById(req.params.classId);
  sendResponse(res, {
    statusCode: 200,
    message: 'Class retrieved successfully',
    data: gymClass,
  });
});

export const ClassController = {
  getAllClasses,
  getClassById,
};
