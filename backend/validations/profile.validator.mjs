import Joi from "joi";

export const MOBILE_PATTERN = /^[0-9]{6,16}$/;
export const MOBILE_MESSAGE = "Mobile number must be 6 to 16 digits";

export const profileValidator = Joi.object({
    section: Joi.string().valid("profile", "email", "password").required(),
  firstName: Joi.string().min(3).max(50),
  lastName: Joi.string().min(3).max(50),
  age: Joi.number().integer().min(12).max(100),
  mobile: Joi.string().pattern(MOBILE_PATTERN).messages({
    "string.pattern.base": MOBILE_MESSAGE,
  }),
  dob: Joi.date(),
  gender: Joi.string().valid("male", "female", "other"),
  occupation: Joi.string().max(100),
  bio: Joi.string().max(500),
  city: Joi.string().max(50),
  state: Joi.string().max(50),
  country: Joi.string().max(50),
  lifestyleTags: Joi.array().items(Joi.string().max(30)),
  photo: Joi.any().optional(),
  removePhoto: Joi.boolean(),
});