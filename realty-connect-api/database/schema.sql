CREATE DATABASE IF NOT EXISTS realty_connect CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE realty_connect;

CREATE TABLE Role (
  RoleID INT NOT NULL AUTO_INCREMENT,
  RoleName VARCHAR(20) NOT NULL,
  Description VARCHAR(100) NULL,
  CONSTRAINT PK_Role PRIMARY KEY (RoleID),
  CONSTRAINT UQ_Role_RoleName UNIQUE (RoleName)
) ENGINE=InnoDB;

CREATE TABLE UserAccount (
  UserID INT NOT NULL AUTO_INCREMENT,
  RoleID INT NOT NULL,
  FirstName VARCHAR(50) NOT NULL,
  LastName VARCHAR(50) NOT NULL,
  Email VARCHAR(100) NOT NULL,
  PasswordHash VARCHAR(255) NOT NULL,
  PhoneNumber VARCHAR(15) NULL,
  AccountStatus VARCHAR(10) NOT NULL DEFAULT 'Active',
  DateRegistered DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT PK_UserAccount PRIMARY KEY (UserID),
  CONSTRAINT UQ_UserAccount_Email UNIQUE (Email),
  CONSTRAINT FK_UserAccount_Role FOREIGN KEY (RoleID) REFERENCES Role (RoleID) ON DELETE RESTRICT,
  CONSTRAINT CHK_UserAccount_AccountStatus CHECK (AccountStatus IN ('Active','Suspended'))
) ENGINE=InnoDB;

CREATE TABLE PropertyType (
  PropertyTypeID INT NOT NULL AUTO_INCREMENT,
  TypeName VARCHAR(30) NOT NULL,
  Description VARCHAR(100) NULL,
  CONSTRAINT PK_PropertyType PRIMARY KEY (PropertyTypeID),
  CONSTRAINT UQ_PropertyType_TypeName UNIQUE (TypeName)
) ENGINE=InnoDB;

CREATE TABLE Property (
  PropertyID INT NOT NULL AUTO_INCREMENT,
  OwnerID INT NOT NULL,
  PropertyTypeID INT NOT NULL,
  Title VARCHAR(100) NOT NULL,
  Description TEXT NULL,
  ListingType VARCHAR(10) NOT NULL,
  Price DECIMAL(12,2) NOT NULL,
  Location VARCHAR(150) NOT NULL,
  Bedrooms TINYINT NULL,
  Bathrooms TINYINT NULL,
  FloorArea DECIMAL(8,2) NULL,
  ListingStatus VARCHAR(10) NOT NULL DEFAULT 'Pending',
  DatePosted DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT PK_Property PRIMARY KEY (PropertyID),
  CONSTRAINT FK_Property_Owner FOREIGN KEY (OwnerID) REFERENCES UserAccount (UserID) ON DELETE RESTRICT,
  CONSTRAINT FK_Property_PropertyType FOREIGN KEY (PropertyTypeID) REFERENCES PropertyType (PropertyTypeID) ON DELETE RESTRICT,
  CONSTRAINT CHK_Property_ListingType CHECK (ListingType IN ('Sale','Rent')),
  CONSTRAINT CHK_Property_Price CHECK (Price > 0),
  CONSTRAINT CHK_Property_Bedrooms CHECK (Bedrooms >= 0),
  CONSTRAINT CHK_Property_Bathrooms CHECK (Bathrooms >= 0),
  CONSTRAINT CHK_Property_FloorArea CHECK (FloorArea > 0),
  CONSTRAINT CHK_Property_ListingStatus CHECK (ListingStatus IN ('Pending','Approved','Rejected','Closed')),
  INDEX IX_Property_Search (ListingStatus, ListingType, Price)
) ENGINE=InnoDB;

CREATE TABLE PropertyImage (
  ImageID INT NOT NULL AUTO_INCREMENT,
  PropertyID INT NOT NULL,
  ImageURL VARCHAR(255) NOT NULL,
  IsPrimary BOOLEAN NOT NULL DEFAULT FALSE,
  DateUploaded DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT PK_PropertyImage PRIMARY KEY (ImageID),
  CONSTRAINT FK_PropertyImage_Property FOREIGN KEY (PropertyID) REFERENCES Property (PropertyID) ON DELETE CASCADE
) ENGINE=InnoDB;

CREATE TABLE ListingApproval (
  ApprovalID INT NOT NULL AUTO_INCREMENT,
  PropertyID INT NOT NULL,
  AdminID INT NOT NULL,
  Decision VARCHAR(10) NOT NULL,
  Remarks VARCHAR(255) NULL,
  DateReviewed DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT PK_ListingApproval PRIMARY KEY (ApprovalID),
  CONSTRAINT FK_ListingApproval_Property FOREIGN KEY (PropertyID) REFERENCES Property (PropertyID) ON DELETE RESTRICT,
  CONSTRAINT FK_ListingApproval_Admin FOREIGN KEY (AdminID) REFERENCES UserAccount (UserID) ON DELETE RESTRICT,
  CONSTRAINT CHK_ListingApproval_Decision CHECK (Decision IN ('Approved','Rejected'))
) ENGINE=InnoDB;

CREATE TABLE Inquiry (
  InquiryID INT NOT NULL AUTO_INCREMENT,
  PropertyID INT NOT NULL,
  SeekerID INT NOT NULL,
  Subject VARCHAR(100) NOT NULL,
  InquiryStatus VARCHAR(10) NOT NULL DEFAULT 'Open',
  DateCreated DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT PK_Inquiry PRIMARY KEY (InquiryID),
  CONSTRAINT FK_Inquiry_Property FOREIGN KEY (PropertyID) REFERENCES Property (PropertyID) ON DELETE RESTRICT,
  CONSTRAINT FK_Inquiry_Seeker FOREIGN KEY (SeekerID) REFERENCES UserAccount (UserID) ON DELETE RESTRICT,
  CONSTRAINT CHK_Inquiry_InquiryStatus CHECK (InquiryStatus IN ('Open','Replied','Closed'))
) ENGINE=InnoDB;

CREATE TABLE Message (
  MessageID INT NOT NULL AUTO_INCREMENT,
  InquiryID INT NOT NULL,
  SenderID INT NOT NULL,
  MessageText TEXT NOT NULL,
  DateSent DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT PK_Message PRIMARY KEY (MessageID),
  CONSTRAINT FK_Message_Inquiry FOREIGN KEY (InquiryID) REFERENCES Inquiry (InquiryID) ON DELETE CASCADE,
  CONSTRAINT FK_Message_Sender FOREIGN KEY (SenderID) REFERENCES UserAccount (UserID) ON DELETE RESTRICT
) ENGINE=InnoDB;

CREATE TABLE Notification (
  NotificationID INT NOT NULL AUTO_INCREMENT,
  UserID INT NOT NULL,
  InquiryID INT NULL,
  Channel VARCHAR(5) NOT NULL,
  NotificationText VARCHAR(255) NOT NULL,
  DeliveryStatus VARCHAR(10) NOT NULL DEFAULT 'Pending',
  DateSent DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT PK_Notification PRIMARY KEY (NotificationID),
  CONSTRAINT FK_Notification_User FOREIGN KEY (UserID) REFERENCES UserAccount (UserID) ON DELETE CASCADE,
  CONSTRAINT FK_Notification_Inquiry FOREIGN KEY (InquiryID) REFERENCES Inquiry (InquiryID) ON DELETE SET NULL,
  CONSTRAINT CHK_Notification_Channel CHECK (Channel IN ('Email','SMS')),
  CONSTRAINT CHK_Notification_DeliveryStatus CHECK (DeliveryStatus IN ('Sent','Failed','Pending'))
) ENGINE=InnoDB;
